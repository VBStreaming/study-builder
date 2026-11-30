import {
  existsSync, linkSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, sep } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  canonicalJson, CODEX_CONFIG_OVERRIDES, createCodexProvider, MAX_STAGE_RESPONSE_BYTES, ProviderFault,
} from "@study-builder/core";
import type { CodexProcessDriver, CodexSpawnRequest, CodexSpawnResult, ProviderRequest } from "@study-builder/core";

const canary = "synthetic-private-codex-fixture";
const executable = "/synthetic/bin/codex";
const model = "fixture-model";
const flags = [
  "--model", "--skip-git-repo-check", "--sandbox", "--ephemeral", "--ignore-user-config",
  "--ignore-rules", "--strict-config", "--output-last-message", "-c",
];
const overrides = [
  "approval_policy=\"never\"", "web_search=\"disabled\"", "features.shell_tool=false", "features.shell_snapshot=false",
  "features.unified_exec=false", "features.hooks=false", "features.apps=false", "features.plugins=false",
  "mcp_servers={}", "agents.enabled=false", "features.multi_agent_v2=false", "features.apply_patch_freeform=false",
  "features.view_image=false", "features.image_generation=false", "features.code_mode=false", "features.tool_search=false",
  "features.sleep_tool=false", "tools.update_plan.enabled=false",
  "skills.bundled.enabled=false", "skills.include_instructions=false",
];
const capabilities = {
  flags, sandboxModes: ["read-only"], approvalPolicies: ["never"],
  configOverrides: overrides, noTools: true,
};
const request = {
  stage: "draft", promptVersion: 1, input: { topic: canary, sections: [{ title: "경계", id: 1 }] },
} satisfies ProviderRequest;
const repair = { issues: [{ path: ["sections", 0], code: "INVALID_TYPE" }] } as const;
const goodText = "  {\"title\":\"최종\"}\n";
const envKeys = ["PATH", "LANG", "LC_ALL", "HOME", "TMPDIR", "TERM"];

let tempRoot: string;
let originalEnv: NodeJS.ProcessEnv;
let originalTmpdir: string | undefined;
beforeEach(() => {
  originalEnv = process.env;
  originalTmpdir = originalEnv.TMPDIR;
  tempRoot = mkdtempSync(join(tmpdir(), "study-builder-codex-test-"));
  // Node's os.tmpdir() reads the native environment on POSIX.
  originalEnv.TMPDIR = tempRoot;
  process.env = {
    PATH: "/synthetic/bin", LANG: "C", LC_ALL: "C", HOME: "/synthetic/home", TMPDIR: tempRoot, TERM: "dumb",
    STUDY_BUILDER_API_KEY: canary, ACCESS_TOKEN: canary, CLIENT_SECRET: canary, OPENAI_API_KEY: canary,
    CODEX_HOME: canary, SSH_AUTH_SOCK: canary, HTTP_PROXY: canary,
    NODE_OPTIONS: canary, STUDY_BUILDER_TEST_SENTINEL: canary,
  };
});
afterEach(() => {
  process.env = originalEnv;
  if (originalTmpdir === undefined) delete originalEnv.TMPDIR;
  else originalEnv.TMPDIR = originalTmpdir;
  vi.useRealTimers();
  rmSync(tempRoot, { recursive: true, force: true });
});

function provider(driver: CodexProcessDriver, timeoutMs = 5_000) {
  return createCodexProvider({ driver, executable, model, capabilities, timeoutMs });
}

function lastMessage(spawn: CodexSpawnRequest) {
  if (dirname(spawn.cwd) !== tempRoot) throw new Error("Expected a fresh cwd inside the test temp directory");
  return join(spawn.cwd, "last-message.txt");
}

function expectFault(error: unknown, code: ProviderFault["code"]) {
  expect(error).toBeInstanceOf(ProviderFault);
  expect(error).toMatchObject({ name: "ProviderFault", code, message: code });
  expect(error).not.toHaveProperty("cause");
  expect(JSON.stringify(error)).not.toContain(canary);
  expect(Object.getOwnPropertyNames(error).sort()).toEqual(Object.getOwnPropertyNames(new ProviderFault(code)).sort());
  expect((error as Error).stack).not.toContain(canary);
  expect((error as Error).stack).not.toContain(goodText);
}

describe("Codex adapter", () => {
  it("sends canonical requests on stdin and reads only each call's last message", async () => {
    const modes: number[] = [];
    const driver = vi.fn<CodexProcessDriver>(async (spawn) => {
      const output = lastMessage(spawn);
      modes.push(statSync(spawn.cwd).mode & 0o777);
      writeFileSync(output, goodText);
      return {
        exitCode: 0,
        get stdout(): never { throw new Error(canary); },
        get stderr(): never { throw new Error(canary); },
      };
    });
    const adapter = provider(driver);
    const inputs = [request, { ...request, repair }];
    await expect(Promise.all(inputs.map((input) => adapter.generate(input)))).resolves.toEqual([goodText, goodText]);
    expect(driver).toHaveBeenCalledTimes(2);
    expect(modes).toEqual([0o700, 0o700]);
    const spawns = driver.mock.calls.map(([spawn]) => spawn);
    expect(spawns.map((spawn) => spawn.stdin).sort()).toEqual(inputs.map((input) => canonicalJson(input)).sort());
    expect(new Set(spawns.map((spawn) => spawn.cwd)).size).toBe(2);
    for (const spawn of spawns) {
      expect(spawn.executable).toBe(executable);
      expect(isAbsolute(spawn.cwd)).toBe(true);
      expect(spawn.cwd.startsWith(process.cwd() + sep)).toBe(false);
      expect(spawn.timeoutMs).toBeGreaterThan(0);
      expect(spawn.timeoutMs).toBeLessThanOrEqual(5_000);
      expect(Object.keys(spawn.env).filter((key) => !envKeys.includes(key))).toEqual([]);
      expect(JSON.stringify(spawn.env)).not.toContain(canary);
      expect(spawn.argv).toEqual([
        "exec", "--skip-git-repo-check", "--sandbox", "read-only", "--ephemeral",
        "--ignore-user-config", "--ignore-rules", "--strict-config", "--model", model,
        "--output-last-message", lastMessage(spawn), ...overrides.flatMap((override) => ["-c", override]), "-",
      ]);
    }
    expect(readdirSync(tempRoot)).toEqual([]);
  });

  it("preserves UTF-8 text at the exact byte limit", async () => {
    const text = "é".repeat(MAX_STAGE_RESPONSE_BYTES / 2);
    const adapter = provider(async (spawn) => {
      writeFileSync(lastMessage(spawn), text);
      return { exitCode: 0 };
    });
    await expect(adapter.generate(request)).resolves.toBe(text);
    expect(readdirSync(tempRoot)).toEqual([]);
  });

  it.each([
    ["nonzero despite final file", goodText, { exitCode: 1 }, "PROVIDER_TRANSPORT"],
    ["missing despite stdout", undefined, { exitCode: 0 }, "PROVIDER_TRANSPORT"],
    ["one byte over limit", "é".repeat(MAX_STAGE_RESPONSE_BYTES / 2) + "a", { exitCode: 0 }, "PROVIDER_TRANSPORT"],
    ["missing exit code", goodText, { exitCode: null }, "PROVIDER_TRANSPORT"],
    ["driver-reported kill despite exit zero", goodText, { exitCode: 0, killed: true }, "PROVIDER_TRANSPORT"],
    ["driver timeout", goodText, { exitCode: null, killed: true, timedOut: true }, "PROVIDER_TIMEOUT"],
  ] as const)("reports only a typed fault for %s and cleans up", async (_reason, output, result, code) => {
    const driver = vi.fn<CodexProcessDriver>(async (spawn) => {
      if (output !== undefined) writeFileSync(lastMessage(spawn), output);
      return { ...result, stdout: goodText, stderr: canary };
    });
    const error: unknown = await provider(driver).generate(request).catch((reason: unknown) => reason);
    expectFault(error, code);
    expect(driver).toHaveBeenCalledTimes(1);
    expect(readdirSync(tempRoot)).toEqual([]);
  });

  it("drops driver error text, attached metadata and cause", async () => {
    const driver = vi.fn<CodexProcessDriver>(async (spawn) => {
      writeFileSync(lastMessage(spawn), goodText);
      throw Object.assign(new Error(canary, { cause: new Error(canary) }), { argv: spawn.argv, stdout: goodText });
    });
    const error: unknown = await provider(driver).generate(request).catch((reason: unknown) => reason);
    expectFault(error, "PROVIDER_TRANSPORT");
    expect(driver).toHaveBeenCalledTimes(1);
    expect(readdirSync(tempRoot)).toEqual([]);
  });

  it.each([["symbolic", symlinkSync], ["hard", linkSync]] as const)(
    "refuses a %s link to a message outside the call's cwd", async (_kind, makeLink) => {
      const target = join(tempRoot, "external-message.txt");
      writeFileSync(target, JSON.stringify({ message: canary }));
      let linked = false;
      const adapter = provider(async (spawn) => {
        makeLink(target, lastMessage(spawn));
        linked = true;
        return { exitCode: 0 };
      });
      const error: unknown = await adapter.generate(request).catch((reason: unknown) => reason);
      expect(linked).toBe(true);
      expectFault(error, "PROVIDER_TRANSPORT");
      expect(readdirSync(tempRoot)).toEqual(["external-message.txt"]);
    },
  );

  it.each([".git", ".obsidian"])("refuses an OS temp directory beneath a synthetic %s marker", async (marker) => {
    const nested = join(tempRoot, "nested");
    mkdirSync(nested);
    mkdirSync(join(tempRoot, marker));
    if (marker === ".git") writeFileSync(join(tempRoot, marker, "HEAD"), "ref: refs/heads/fixture\n");
    process.env.TMPDIR = nested;
    originalEnv.TMPDIR = nested;
    const driver = vi.fn<CodexProcessDriver>();
    const error: unknown = await provider(driver).generate(request).catch((reason: unknown) => reason);
    expectFault(error, "INVALID_PROVIDER_INPUT");
    expect(driver).not.toHaveBeenCalled();
    expect(readdirSync(nested)).toEqual([]);
  });

  it("skips the driver for an already aborted request", async () => {
    const driver = vi.fn<CodexProcessDriver>();
    const error: unknown = await provider(driver).generate(request, AbortSignal.abort(canary)).catch((reason: unknown) => reason);
    expectFault(error, "PROVIDER_ABORTED");
    expect(driver).not.toHaveBeenCalled();
    expect(readdirSync(tempRoot)).toEqual([]);
  });
});

function expectInvalidOptions(changes: Record<string, unknown>) {
  const driver = vi.fn<CodexProcessDriver>();
  try {
    createCodexProvider({ driver, executable, model, capabilities, ...changes });
  } catch (error) {
    expectFault(error, "INVALID_PROVIDER_INPUT");
    expect(driver).not.toHaveBeenCalled();
    expect(readdirSync(tempRoot)).toEqual([]);
    return;
  }
  throw new Error("Expected invalid provider options to fail at construction");
}

describe("Codex configuration guard", () => {
  it.each([
    { model: undefined }, { model: "" }, { model: "--json" },
    { executable: undefined }, { executable: "" }, { executable: "bin/codex" },
    { driver: undefined }, { capabilities: undefined }, { timeoutMs: 0 }, { timeoutMs: Infinity },
    { argv: ["exec"] }, { sandbox: "workspace-write" }, { approvalPolicy: "on-request" },
  ])("rejects invalid options %j before invoking a driver", (changes) => expectInvalidOptions(changes));

  it.each([
    "--dangerously-bypass-approvals-and-sandbox", "--dangerously-bypass-hook-trust", "--approve-for-me",
    "--json", "--add-dir", "--worktree", "--cd", "--trust", "--remote", "--image", "--oss", "--profile",
    "--enable", "--future-option",
  ])("rejects caller-supplied %s", (option) => expectInvalidOptions({ extraArgs: [option] }));

  it.each(flags)("requires support for %s", (flag) => {
    expectInvalidOptions({ capabilities: { ...capabilities, flags: flags.filter((value) => value !== flag) } });
  });
  it("advertises the pinned assignments needed by a capability manifest", () => {
    expect(CODEX_CONFIG_OVERRIDES).toEqual(overrides);
  });
  it.each(overrides)("requires support for %s", (missing) => {
    const configOverrides = overrides.filter((value) => value !== missing);
    expectInvalidOptions({ capabilities: { ...capabilities, configOverrides } });
  });
  it.each([
    { sandboxModes: ["workspace-write"] }, { approvalPolicies: ["on-request"] }, { noTools: false },
    { noTools: undefined },
  ])("fails closed on incomplete sandbox, approval or tool assurances %j", (change) => {
    expectInvalidOptions({ capabilities: { ...capabilities, ...change } });
  });
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { resolve, promise };
}

describe("Codex cancellation", () => {
  it.each(["caller abort", "deadline"])("waits for the driver to reap after %s before cleanup", async (reason) => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const timeoutMs = 30_000;
    const started = deferred<{ spawn: CodexSpawnRequest; signal?: AbortSignal }>();
    const reaped = deferred<CodexSpawnResult>();
    const driver: CodexProcessDriver = async (spawn, signal) => {
      started.resolve({ spawn, signal });
      return reaped.promise;
    };
    const controller = new AbortController();
    let settled = false;
    const result = provider(driver, timeoutMs).generate(request, controller.signal)
      .catch((error: unknown) => error)
      .finally(() => { settled = true; });
    const { spawn, signal } = await started.promise;
    try {
      if (reason === "caller abort") controller.abort(canary);
      else await vi.advanceTimersByTimeAsync(timeoutMs);
      await new Promise<void>((done) => setImmediate(done));
      expect(signal?.aborted).toBe(true);
      expect(existsSync(spawn.cwd)).toBe(true);
      expect(settled).toBe(false);
      writeFileSync(lastMessage(spawn), goodText);
    } finally {
      reaped.resolve({ exitCode: 0 });
    }
    expectFault(await result, reason === "caller abort" ? "PROVIDER_ABORTED" : "PROVIDER_TIMEOUT");
    expect(readdirSync(tempRoot)).toEqual([]);
  });
});
