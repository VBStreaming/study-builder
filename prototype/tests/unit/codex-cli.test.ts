import { chmod, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { delimiter, join, sep } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { CodexCliService } from "../../electron/provider/codex-cli.js"
import type { ProviderStreamEvent } from "../../electron/provider/openai-compatible.js"

const roots: string[] = []

afterEach(async () => {
  await Promise.all(roots.splice(0).map(async (root) => {
    await rm(root, { recursive: true, force: true })
  }))
})

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "study-builder-codex-test-"))
  roots.push(root)
  const executable = join(root, "codex")
  const argsPath = join(root, "args.txt")
  const stdinPath = join(root, "stdin.txt")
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
  exit 0
fi
if [ "\${1:-}" = "exec" ]; then
  printf '%s\\n' "$@" > "$CODEX_TEST_ARGS"
  cat > "$CODEX_TEST_STDIN"
  pwd > "$CODEX_TEST_CWD"
  echo '{"type":"item.completed","item":{"type":"agent_message","text":"pong"}}'
  exit 0
fi
exit 2
`, "utf8")
  await chmod(executable, 0o755)
  const runtimeDirectory = join(root, "runtime")
  const service = new CodexCliService({
    platform: "linux",
    env: {
      PATH: `${root}:${process.env["PATH"] ?? ""}`,
      CODEX_TEST_ARGS: argsPath,
      CODEX_TEST_STDIN: stdinPath,
      CODEX_TEST_CWD: cwdPath,
    },
    runtimeDirectory,
  })
  return { service, runtimeDirectory, argsPath, stdinPath, cwdPath }
}

describe("CodexCliService", () => {
  it("reuses the official CLI login status and streams a bounded read-only ephemeral turn", async () => {
    const { service, runtimeDirectory, argsPath, stdinPath, cwdPath } = await fixture()

    const status = await service.authStatus()
    const events: ProviderStreamEvent[] = []
    await service.stream({
      model: "",
      messages: [{ role: "user", content: "approved learning context" }],
      timeoutMs: 5_000,
      maxBytes: 64 * 1_024,
      onEvent: (event) => events.push(event),
    })

    expect(status).toMatchObject({
      installed: true,
      loggedIn: true,
      version: "codex-cli 1.2.3",
    })
    expect(events).toEqual([
      { kind: "chunk", text: "pong" },
      { kind: "done" },
    ])
    const args = await readFile(argsPath, "utf8")
    expect(args).toContain("--json")
    expect(args).toContain("--ephemeral")
    expect(args).toContain("--sandbox\nread-only")
    expect(await readFile(stdinPath, "utf8")).toContain("approved learning context")
    const canonicalRuntimeDirectory = await realpath(runtimeDirectory)
    expect(
      (await readFile(cwdPath, "utf8"))
        .trim()
        .startsWith(`${canonicalRuntimeDirectory}${sep}`),
    ).toBe(true)
  })

  it("starts login only after explicit confirmation", async () => {
    const { service } = await fixture()

    await expect(service.login(false as true)).rejects.toMatchObject({ code: "INVALID_INPUT" })
    await expect(service.login(true)).resolves.toEqual({ started: true })
  })
})
