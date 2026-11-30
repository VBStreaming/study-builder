import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const bin = fileURLToPath(new URL("../packages/cli/bin/study-builder.js", import.meta.url));

function runCli(...args: string[]) {
  return spawnSync(process.execPath, [bin, ...args], {
    env: {},
    encoding: "utf8",
    timeout: 5_000,
  });
}

describe("built local CLI", () => {
  it("resolves the core workspace and displays help without environment configuration", () => {
    const result = runCli("--help");

    expect(result.status).toBe(0);
    expect(result.stderr).toBe("");
    expect(result.stdout).toContain("Usage: study-builder");
    expect(result.stdout).toContain("textbook format: v1");
  });

  it("rejects an unsupported command without echoing its input", () => {
    const result = runCli("unrecognized-input");

    expect(result.status).toBe(2);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("study-builder --help");
    expect(result.stderr).not.toContain("unrecognized-input");
  });
});
