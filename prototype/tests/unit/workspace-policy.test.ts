import { mkdtemp, mkdir, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  WORKSPACE_LIMITS,
  isIgnoredWorkspacePath,
  isSupportedTextPath,
  resolveWorkspacePath,
  validateContextSize,
  validateFileSize,
  validateTreeEntryCount,
  type WorkspaceResult,
} from "../../electron/workspace/workspace-policy.js";
import {
  pickWorkspace,
  type NativeDirectoryPicker,
} from "../../electron/workspace/workspace-picker.js";

const temporaryRoots: string[] = [];

async function createFixture(): Promise<{
  readonly sandbox: string;
  readonly root: string;
  readonly outside: string;
}> {
  const sandbox = await mkdtemp(path.join(tmpdir(), "study-builder-workspace-"));
  temporaryRoots.push(sandbox);
  const root = path.join(sandbox, "workspace");
  const outside = path.join(sandbox, "workspace-evil");
  await mkdir(path.join(root, "src"), { recursive: true });
  await mkdir(outside);
  await writeFile(path.join(root, "src", "main.ts"), "export const safe = true;\n");
  await writeFile(path.join(root, "src", "%2e%2e.ts"), "literal encoded name\n");
  await writeFile(path.join(outside, "untouched.ts"), "outside remains unchanged\n");
  return { sandbox, root, outside };
}

function expectErrorCode<T>(
  result: WorkspaceResult<T>,
  code: "INVALID_INPUT" | "PERMISSION_DENIED" | "NOT_FOUND",
): void {
  expect(result.ok).toBe(false);
  if (!result.ok) {
    expect(result.error.code).toBe(code);
    expect(result.error.message).not.toMatch(/[\\/](Users|private|tmp)[\\/]/);
  }
}

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((temporaryRoot) =>
      rm(temporaryRoot, { recursive: true, force: true }),
    ),
  );
});

describe("workspace path policy", () => {
  it("grants canonical root and accepts contained text paths", async () => {
    // Given: a native picker selects a workspace containing a nested text file.
    const { sandbox, root } = await createFixture();
    const selectedLink = path.join(sandbox, "selected-workspace");
    await symlink(root, selectedLink, "dir");
    const picker: NativeDirectoryPicker = async () => ({
      canceled: false,
      filePaths: [selectedLink],
    });

    // When: main establishes the grant and resolves renderer-relative paths.
    const picked = await pickWorkspace(picker);
    expect(picked.ok).toBe(true);
    if (!picked.ok || picked.value === null) {
      throw new Error("Expected a workspace grant");
    }
    const nested = await resolveWorkspacePath(picked.value, "src\\main.ts");
    const encodedLooking = await resolveWorkspacePath(
      picked.value,
      "src/%2e%2e.ts",
    );

    // Then: only canonical, contained, supported text paths are returned.
    expect(picked.value).toEqual({
      displayName: "workspace",
      canonicalRoot: await realpath(root),
    });
    expect(nested).toEqual({
      ok: true,
      value: path.join(await realpath(root), "src", "main.ts"),
    });
    expect(encodedLooking.ok).toBe(true);
    expect(isIgnoredWorkspacePath("src/main.ts")).toBe(false);
    expect(isSupportedTextPath("src/main.ts")).toBe(true);
  });

  it("rejects traversal absolute and symlink escape paths", async () => {
    // Given: a granted root has file and directory symlinks to an outside target.
    const { root, outside } = await createFixture();
    await symlink(path.join(outside, "untouched.ts"), path.join(root, "linked.ts"));
    await symlink(outside, path.join(root, "linked-dir"));
    const grant = {
      displayName: "workspace",
      canonicalRoot: await realpath(root),
    };
    const outsideBefore = await readFile(path.join(outside, "untouched.ts"), "utf8");

    // When: renderer-controlled paths attempt every escape form.
    const deniedAttempts = await Promise.all([
      resolveWorkspacePath(grant, "../workspace-evil/untouched.ts"),
      resolveWorkspacePath(grant, "src/../../workspace-evil/untouched.ts"),
      resolveWorkspacePath(grant, "linked.ts"),
      resolveWorkspacePath(grant, "linked-dir/untouched.ts"),
    ]);
    const invalidAttempts = await Promise.all([
      resolveWorkspacePath(grant, "/etc/hosts"),
      resolveWorkspacePath(grant, "C:\\Windows\\system.ini"),
      resolveWorkspacePath(grant, "\\\\server\\share\\file.ts"),
    ]);

    // Then: all attempts are denied before an outside file can be opened or changed.
    for (const attempt of deniedAttempts) {
      expectErrorCode(attempt, "PERMISSION_DENIED");
    }
    for (const attempt of invalidAttempts) {
      expectErrorCode(attempt, "INVALID_INPUT");
    }
    expect(await readFile(path.join(outside, "untouched.ts"), "utf8")).toBe(
      outsideBefore,
    );
  });

  it("allows an empty path only for the root tree request", async () => {
    // Given: a canonical workspace grant.
    const { root } = await createFixture();
    const grant = {
      displayName: "workspace",
      canonicalRoot: await realpath(root),
    };

    // When: root and non-root operations resolve an empty relative path.
    const treeRoot = await resolveWorkspacePath(grant, "", "tree");
    const fileRoot = await resolveWorkspacePath(grant, "");

    // Then: only the explicit tree-root contract succeeds.
    expect(treeRoot).toEqual({ ok: true, value: await realpath(root) });
    expectErrorCode(fileRoot, "INVALID_INPUT");
  });

  it("rejects malformed missing ignored and secret paths", async () => {
    // Given: a canonical workspace grant with ignored and hidden-secret entries.
    const { root } = await createFixture();
    await mkdir(path.join(root, "dist"));
    await writeFile(path.join(root, "dist", "bundle.js"), "generated");
    await writeFile(path.join(root, ".env.local"), "TOKEN=secret");
    const grant = {
      displayName: "workspace",
      canonicalRoot: await realpath(root),
    };

    // When: malformed, absent, generated, and secret paths are resolved.
    const invalid = await Promise.all([
      resolveWorkspacePath(grant, "bad\0name.ts"),
      resolveWorkspacePath(grant, "x".repeat(1_025)),
      resolveWorkspacePath(grant, 42),
    ]);
    const denied = await Promise.all([
      resolveWorkspacePath(grant, "dist/bundle.js"),
      resolveWorkspacePath(grant, ".env.local"),
    ]);
    const missing = await resolveWorkspacePath(grant, "src/missing.ts");

    // Then: each class maps to its stable public error.
    invalid.forEach((result) => expectErrorCode(result, "INVALID_INPUT"));
    denied.forEach((result) => expectErrorCode(result, "PERMISSION_DENIED"));
    expectErrorCode(missing, "NOT_FOUND");
    expect(isIgnoredWorkspacePath("node_modules/pkg/index.js")).toBe(true);
    expect(isIgnoredWorkspacePath("config/credentials.json")).toBe(true);
    expect(isSupportedTextPath("image.png")).toBe(false);
  });

  it("enforces file tree and assistant context caps", () => {
    // Given: the exact accepted byte and entry ceilings.
    expect(WORKSPACE_LIMITS.maxTreeDepth).toBe(20);
    const cases = [
      [validateFileSize, WORKSPACE_LIMITS.maxFileBytes],
      [validateTreeEntryCount, WORKSPACE_LIMITS.maxTreeEntries],
      [validateContextSize, WORKSPACE_LIMITS.maxContextBytes],
    ] as const;

    // When/Then: the boundary is accepted and the first value above it is rejected.
    for (const [validate, limit] of cases) {
      expect(validate(limit)).toEqual({ ok: true, value: null });
      expectErrorCode(validate(limit + 1), "INVALID_INPUT");
      expectErrorCode(validate(-1), "INVALID_INPUT");
    }
  });
});

describe("workspace picker", () => {
  it("returns success with null when the native picker is cancelled", async () => {
    // Given: the user cancels the main-process native dialog.
    const picker: NativeDirectoryPicker = async (options) => {
      expect(options).toEqual({ properties: ["openDirectory"] });
      return { canceled: true, filePaths: [] };
    };

    // When/Then: cancellation is the idempotent success contract.
    await expect(pickWorkspace(picker)).resolves.toEqual({
      ok: true,
      value: null,
    });
  });

  it("redacts native picker and filesystem errors", async () => {
    // Given: the native service fails with an unrestricted host path.
    const privatePath = "/Users/private/secret-workspace";
    const picker: NativeDirectoryPicker = async () => {
      throw new Error(`Cannot open ${privatePath}`);
    };

    // When: main normalizes the failure.
    const result = await pickWorkspace(picker);

    // Then: the renderer receives only the stable IO error.
    expect(result).toEqual({
      ok: false,
      error: {
        code: "IO_ERROR",
        message: "파일 작업을 완료하지 못했습니다.",
        retryable: true,
      },
    });
    expect(JSON.stringify(result)).not.toContain(privatePath);
  });
});
