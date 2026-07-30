import { chmod, mkdtemp, readFile, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { delimiter, join } from "node:path"
import { describe, expect, it } from "vitest"
import { CodexCliService } from "../../electron/provider/codex-cli.js"
import type { ProviderStreamEvent } from "../../electron/provider/openai-compatible.js"

async function fixture(): Promise<{
  readonly root: string
  readonly executable: string
  readonly argsPath: string
  readonly promptPath: string
  readonly cwdPath: string
}> {
  const root = await mkdtemp(join(tmpdir(), "study-builder-codex-test-"))
  const executable = join(root, "codex")
  const argsPath = join(root, "args.txt")
  const promptPath = join(root, "prompt.txt")
  const cwdPath = join(root, "cwd.txt")
  await writeFile(executable, `#!/bin/sh
set -eu
if [ "\${1:-}" = "--version" ]; then
  echo "codex-cli 1.2.3"
  exit 0
fi
if [ "\${1:-}" = "login" ] && [ "\${2:-}" = "status" ]; then
  echo "Logged in using ChatGPT"
  exit 0
fi
if [ "\${1:-}" = "login" ]; then
  sleep 1
  exit 0
fi
if [ "\${1:-}" = "exec" ]; then
  printf '%s\\n' "$@" > "$STUDY_BUILDER_CODEX_ARGS"
  cat > "$STUDY_BUILDER_CODEX_PROMPT"
  pwd > "$STUDY_BUILDER_CODEX_CWD"
  printf '%s\\n' '{"type":"item.completed","item":{"type":"agent_message","text":"Codex 응답"}}'
  exit 0
fi
exit 2
`)
  await chmod(executable, 0o755)
  return { root, executable, argsPath, promptPath, cwdPath }
}

describe("CodexCliService", () => {
  it("reuses the installed CLI login without reading credential files", async () => {
    if (process.platform === "win32") return
    const test = await fixture()
    const service = new CodexCliService({
      platform: process.platform,
      env: {
        PATH: `${test.root}:${process.env["PATH"] ?? ""}`,
        STUDY_BUILDER_CODEX_ARGS: test.argsPath,
        STUDY_BUILDER_CODEX_PROMPT: test.promptPath,
        STUDY_BUILDER_CODEX_CWD: test.cwdPath,
      },
      runtimeDirectory: join(test.root, "runtime"),
    })

    const status = await service.authStatus()

    expect(status).toEqual({
      installed: true,
      loggedIn: true,
      executablePath: test.executable,
      version: "codex-cli 1.2.3",
      detail: "Logged in using ChatGPT",
    })
    await expect(service.login(true)).resolves.toEqual({ started: true })
    service.dispose()
  })

  it("runs read-only ephemeral JSONL execution in an isolated directory", async () => {
    if (process.platform === "win32") return
    const test = await fixture()
    const service = new CodexCliService({
      platform: process.platform,
      env: {
        PATH: `${test.root}:${process.env["PATH"] ?? ""}`,
        STUDY_BUILDER_CODEX_ARGS: test.argsPath,
        STUDY_BUILDER_CODEX_PROMPT: test.promptPath,
        STUDY_BUILDER_CODEX_CWD: test.cwdPath,
      },
      runtimeDirectory: join(test.root, "runtime"),
    })
    const events: ProviderStreamEvent[] = []

    await service.stream({
      model: "codex-test",
      messages: [{ role: "user", content: "PostController를 설명해줘" }],
      timeoutMs: 2_000,
      maxBytes: 64 * 1_024,
      onEvent: (event) => events.push(event),
    })

    const args = (await readFile(test.argsPath, "utf8")).trim().split("\n")
    expect(args).toEqual(expect.arrayContaining([
      "exec",
      "--json",
      "--ephemeral",
      "--sandbox",
      "read-only",
      "--skip-git-repo-check",
      "--model",
      "codex-test",
      "-",
    ]))
    expect(args).not.toContain("--dangerously-bypass-approvals-and-sandbox")
    expect(await readFile(test.promptPath, "utf8")).toContain("PostController를 설명해줘")
    expect(await readFile(test.promptPath, "utf8")).toContain("Do not inspect the filesystem")
    expect((await readFile(test.cwdPath, "utf8")).trim()).toContain("runtime/run-")
    expect(events).toEqual([
      { kind: "chunk", text: "Codex 응답" },
      { kind: "done" },
    ])
  })
})
