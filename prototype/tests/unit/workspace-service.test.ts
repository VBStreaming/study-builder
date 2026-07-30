import { mkdtemp, mkdir, readFile, realpath, rename, stat, symlink, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WorkspaceService } from "../../electron/workspace/workspace-service.js"

const roots: string[] = []

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "study-builder-workspace-"))
  const trash = await mkdtemp(join(tmpdir(), "study-builder-trash-"))
  roots.push(root, trash)
  await mkdir(join(root, "src"))
  await writeFile(join(root, "src", "main.ts"), "export const value = 1\n")
  return {
    root,
    trash,
    service: new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [root] }),
      trashItem: async (target) => {
        await rename(target, join(trash, target.split("/").at(-1) ?? "entry"))
      },
    }),
  }
}

afterEach(async () => {
  const { rm } = await import("node:fs/promises")
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

describe("WorkspaceService", () => {
  it("returns a stable opaque id when the same workspace is selected again", async () => {
    const { root, trash, service } = await fixture()
    const selected = await service.pick()
    const restarted = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [root] }),
      trashItem: async (target) => {
        await rename(target, join(trash, target.split("/").at(-1) ?? "entry"))
      },
    })
    const reselected = await restarted.pick()

    expect(selected.ok && reselected.ok && selected.value?.id).toBe(
      reselected.ok ? reselected.value?.id : null,
    )
    expect(selected.ok && selected.value?.id).toMatch(/^[a-f0-9]{64}$/u)
    expect(selected.ok && selected.value?.id).not.toContain(root)
  })

  it("restores the last approved workspace without exposing its absolute path", async () => {
    // Given: a selected workspace and a private recent-workspace file.
    const { root, trash } = await fixture()
    const recentWorkspaceFile = join(root, "state", "recent-workspace.json")
    const first = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [root] }),
      trashItem: async (target) => {
        await rename(target, join(trash, target.split("/").at(-1) ?? "entry"))
      },
      recentWorkspaceFile,
    })
    const selected = await first.pick()

    // When: a new Main-process service starts with the same private state file.
    const restarted = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: true, filePaths: [] }),
      trashItem: first.options.trashItem,
      recentWorkspaceFile,
    })
    const restored = await restarted.restore()

    // Then: the same opaque grant is restored and the Renderer-facing value has no host path.
    expect(restored).toEqual(selected)
    expect(JSON.stringify(restored)).not.toContain(root)
    expect(restarted.currentRoot()).toBe(await realpath(root))
  })

  it("creates reads writes and lists bounded workspace text files", async () => {
    // Given: a canonical picker-derived workspace grant.
    const { service } = await fixture()
    expect((await service.pick()).ok).toBe(true)

    // When: a text file and directory are created and the file is saved.
    const created = await service.createFile({ relativePath: "src/new.ts", content: "one" })
    const directory = await service.createDirectory({ relativePath: "notes" })
    expect(created.ok).toBe(true)
    expect(directory.ok).toBe(true)
    if (!created.ok) return
    const saved = await service.writeFile({
      relativePath: "src/new.ts",
      content: "two",
      expectedRevision: created.value.revision,
      confirmed: true,
    })
    const tree = await service.tree({ relativePath: "", maxDepth: 20 })
    const read = await service.readFile({ relativePath: "src/new.ts" })

    // Then: disk and stable sorted metadata reflect the confirmed write.
    expect(saved.ok).toBe(true)
    expect(read).toMatchObject({ ok: true, value: { content: "two" } })
    expect(tree.ok && tree.value.map((entry) => entry.relativePath)).toEqual([
      "notes",
      "src",
      "src/main.ts",
      "src/new.ts",
    ])
  })

  it("rejects stale writes existing destinations binary secret and recursive parents", async () => {
    // Given: a selected workspace with a loaded file revision.
    const { root, service } = await fixture()
    await service.pick()
    const loaded = await service.readFile({ relativePath: "src/main.ts" })
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return
    await writeFile(join(root, "src", "main.ts"), "externally changed\n")
    await writeFile(join(root, "binary.txt"), Buffer.from([0, 1, 2]))

    // When: unsafe/conflicting mutations and reads are attempted.
    const results = [
      await service.writeFile({
        relativePath: "src/main.ts",
        content: "overwrite",
        expectedRevision: loaded.value.revision,
        confirmed: true,
      }),
      await service.createFile({ relativePath: "src/main.ts" }),
      await service.createDirectory({ relativePath: "missing/child" }),
      await service.readFile({ relativePath: "binary.txt" }),
      await service.createFile({ relativePath: ".env", content: "SECRET=1" }),
    ]

    // Then: no unsafe operation succeeds and external bytes survive.
    expect(results.map((result) => result.ok ? "ok" : result.error.code)).toEqual([
      "CONFLICT",
      "CONFLICT",
      "NOT_FOUND",
      "PERMISSION_DENIED",
      "PERMISSION_DENIED",
    ])
    expect(await readFile(join(root, "src", "main.ts"), "utf8")).toBe("externally changed\n")
  })

  it("rejects malformed UTF-8 instead of returning replacement characters", async () => {
    // Given: a selected supported text path containing an invalid UTF-8 byte sequence.
    const { root, service } = await fixture()
    await writeFile(join(root, "invalid.txt"), Buffer.from([0xFF, 0xFE, 0xFD]))
    await service.pick()

    // When: the renderer requests the malformed text file.
    const result = await service.readFile({ relativePath: "invalid.txt" })

    // Then: the file is rejected through the normalized permission envelope.
    expect(result).toMatchObject({
      ok: false,
      error: { code: "PERMISSION_DENIED" },
    })
  })

  it("normalizes omitted create content and enforces the exact UTF-8 byte ceiling", async () => {
    // Given: a selected workspace and the exact 2 MiB ASCII boundary.
    const { root, service } = await fixture()
    await service.pick()
    const limit = "x".repeat(2 * 1_024 * 1_024)

    // When: omitted, empty, non-empty, at-limit, and over-limit files are created.
    const omitted = await service.createFile({ relativePath: "omitted.txt" })
    const empty = await service.createFile({ relativePath: "empty.txt", content: "" })
    const nonEmpty = await service.createFile({ relativePath: "value.txt", content: "value" })
    const atLimit = await service.createFile({ relativePath: "limit.txt", content: limit })
    const overLimit = await service.createFile({
      relativePath: "over.txt",
      content: `${limit}x`,
    })

    // Then: every allowed form is byte-exact and the oversized destination is never created.
    expect([omitted.ok, empty.ok, nonEmpty.ok, atLimit.ok]).toEqual([
      true,
      true,
      true,
      true,
    ])
    expect(overLimit).toMatchObject({ ok: false, error: { code: "PERMISSION_DENIED" } })
    expect(await readFile(join(root, "omitted.txt"), "utf8")).toBe("")
    expect(await readFile(join(root, "empty.txt"), "utf8")).toBe("")
    expect(await readFile(join(root, "value.txt"), "utf8")).toBe("value")
    expect((await stat(join(root, "limit.txt"))).size).toBe(2 * 1_024 * 1_024)
    await expect(stat(join(root, "over.txt"))).rejects.toMatchObject({ code: "ENOENT" })
  })

  it("renames without overwrite and retires directory sources through OS trash", async () => {
    // Given: a file and directory with authoritative revisions.
    const { root, trash, service } = await fixture()
    await service.pick()
    const file = await service.readFile({ relativePath: "src/main.ts" })
    const tree = await service.tree({ relativePath: "", maxDepth: 20 })
    expect(file.ok && tree.ok).toBe(true)
    if (!file.ok || !tree.ok) return
    const src = tree.value.find((entry) => entry.relativePath === "src")
    expect(src).toBeDefined()
    if (src === undefined) return

    // When: the file and then its parent directory are renamed.
    const renamedFile = await service.rename({
      fromRelativePath: "src/main.ts",
      toRelativePath: "src/index.ts",
      expectedRevision: file.value.revision,
    })
    const refreshed = await service.tree({ relativePath: "", maxDepth: 20 })
    const refreshedSrc = refreshed.ok
      ? refreshed.value.find((entry) => entry.relativePath === "src")
      : undefined
    expect(refreshedSrc).toBeDefined()
    if (refreshedSrc === undefined) return
    const renamedDirectory = await service.rename({
      fromRelativePath: "src",
      toRelativePath: "source",
      expectedRevision: refreshedSrc.revision,
    })

    // Then: destinations exist, source was recoverably trashed, and no overwrite occurred.
    expect(renamedFile.ok).toBe(true)
    expect(renamedDirectory.ok).toBe(true)
    expect(await readFile(join(root, "source", "index.ts"), "utf8")).toContain("value")
    expect((await stat(join(trash, "src"))).isDirectory()).toBe(true)
  })

  it("keeps both directory copies and returns the fixed envelope when trash retirement fails", async () => {
    // Given: a selected directory and an injected OS-trash failure.
    const base = await fixture()
    const service = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [base.root] }),
      trashItem: async () => {
        throw new Error("private OS failure")
      },
    })
    await service.pick()
    const tree = await service.tree({ relativePath: "", maxDepth: 20 })
    const src = tree.ok
      ? tree.value.find((entry) => entry.relativePath === "src")
      : undefined
    expect(src).toBeDefined()
    if (src === undefined) return

    // When: copy verification succeeds but source retirement fails.
    const result = await service.rename({
      fromRelativePath: "src",
      toRelativePath: "source",
      expectedRevision: src.revision,
    })

    // Then: both copies remain and the renderer receives only the fixed public error.
    expect(result).toEqual({
      ok: false,
      error: {
        code: "IO_ERROR",
        message: "The folder was copied, but the original could not be moved to Trash. Both folders remain; review them before continuing.",
        retryable: false,
      },
    })
    expect((await stat(join(base.root, "src"))).isDirectory()).toBe(true)
    expect((await stat(join(base.root, "source"))).isDirectory()).toBe(true)
  })

  it("keeps both file copies when the source changes after the exclusive copy", async () => {
    // Given: a selected source file and a race injected immediately after its exclusive copy.
    const base = await fixture()
    const service = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [base.root] }),
      trashItem: base.service.options.trashItem,
      afterCopy: async (kind, source) => {
        if (kind === "file") await writeFile(source, "changed during rename\n")
      },
    })
    await service.pick()
    const loaded = await service.readFile({ relativePath: "src/main.ts" })
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return

    // When: source revision verification detects the concurrent mutation.
    const result = await service.rename({
      fromRelativePath: "src/main.ts",
      toRelativePath: "src/copied.ts",
      expectedRevision: loaded.value.revision,
    })

    // Then: the rename reports a conflict and preserves both recoverable copies.
    expect(result).toMatchObject({ ok: false, error: { code: "CONFLICT" } })
    expect(await readFile(join(base.root, "src", "main.ts"), "utf8"))
      .toBe("changed during rename\n")
    expect(await readFile(join(base.root, "src", "copied.ts"), "utf8"))
      .toBe("export const value = 1\n")
  })

  it("keeps both file copies when source retirement fails", async () => {
    // Given: a selected source file whose injected unlink operation fails.
    const base = await fixture()
    const service = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [base.root] }),
      trashItem: base.service.options.trashItem,
      retireFile: async () => {
        throw new Error("private unlink failure")
      },
    })
    await service.pick()
    const loaded = await service.readFile({ relativePath: "src/main.ts" })
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return

    // When: exclusive copy succeeds but the source cannot be retired.
    const result = await service.rename({
      fromRelativePath: "src/main.ts",
      toRelativePath: "src/copied.ts",
      expectedRevision: loaded.value.revision,
    })

    // Then: the fixed public IO error is returned and neither copy is removed.
    expect(result).toMatchObject({ ok: false, error: { code: "IO_ERROR" } })
    expect(await readFile(join(base.root, "src", "main.ts"), "utf8"))
      .toBe("export const value = 1\n")
    expect(await readFile(join(base.root, "src", "copied.ts"), "utf8"))
      .toBe("export const value = 1\n")
  })

  it("preserves the source when the exclusive file copy fails", async () => {
    // Given: a selected source file and an injected exclusive-copy fault.
    const base = await fixture()
    const service = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [base.root] }),
      trashItem: base.service.options.trashItem,
      copyFileExclusive: async () => {
        throw new Error("private copy failure")
      },
    })
    await service.pick()
    const loaded = await service.readFile({ relativePath: "src/main.ts" })
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return

    // When: the no-overwrite copy step fails before destination creation.
    const result = await service.rename({
      fromRelativePath: "src/main.ts",
      toRelativePath: "src/copied.ts",
      expectedRevision: loaded.value.revision,
    })

    // Then: the source bytes remain and the destination does not appear.
    expect(result).toMatchObject({ ok: false, error: { code: "IO_ERROR" } })
    expect(await readFile(join(base.root, "src", "main.ts"), "utf8"))
      .toBe("export const value = 1\n")
    await expect(stat(join(base.root, "src", "copied.ts")))
      .rejects.toMatchObject({ code: "ENOENT" })
  })

  it("keeps both directories when destination manifest verification fails", async () => {
    // Given: a selected directory and a copied destination mutated before verification.
    const base = await fixture()
    const service = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [base.root] }),
      trashItem: base.service.options.trashItem,
      afterCopy: async (kind, _source, destination) => {
        if (kind === "directory") {
          await writeFile(join(destination, "main.ts"), "different destination\n")
        }
      },
    })
    await service.pick()
    const tree = await service.tree({ relativePath: "", maxDepth: 20 })
    const source = tree.ok
      ? tree.value.find((entry) => entry.relativePath === "src")
      : undefined
    expect(source).toBeDefined()
    if (source === undefined) return

    // When: the copied manifest no longer matches the unchanged source manifest.
    const result = await service.rename({
      fromRelativePath: "src",
      toRelativePath: "source",
      expectedRevision: source.revision,
    })

    // Then: the operation conflicts and preserves both inspectable directories.
    expect(result).toMatchObject({ ok: false, error: { code: "CONFLICT" } })
    expect(await readFile(join(base.root, "src", "main.ts"), "utf8"))
      .toBe("export const value = 1\n")
    expect(await readFile(join(base.root, "source", "main.ts"), "utf8"))
      .toBe("different destination\n")
  })

  it("rejects directory rename when any descendant is secret or an outside symlink", async () => {
    // Given: selected directories containing a secret file and a symlink to outside the grant.
    const base = await fixture()
    await mkdir(join(base.root, "secret-source"))
    await writeFile(join(base.root, "secret-source", ".env"), "TOKEN=private")
    await mkdir(join(base.root, "link-source"))
    await writeFile(join(base.trash, "outside.txt"), "outside")
    await symlink(join(base.trash, "outside.txt"), join(base.root, "link-source", "escape.txt"))
    const trashItem = vi.fn<() => Promise<void>>()
    const service = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [base.root] }),
      trashItem,
    })
    await service.pick()
    const tree = await service.tree({ relativePath: "", maxDepth: 20 })
    expect(tree.ok).toBe(true)
    if (!tree.ok) return
    const secretSource = tree.value.find((entry) => entry.relativePath === "secret-source")
    const linkSource = tree.value.find((entry) => entry.relativePath === "link-source")
    expect(secretSource).toBeDefined()
    expect(linkSource).toBeDefined()
    if (secretSource === undefined || linkSource === undefined) return

    // When: each unsafe directory is submitted to the real rename service.
    const secretResult = await service.rename({
      fromRelativePath: "secret-source",
      toRelativePath: "secret-destination",
      expectedRevision: secretSource.revision,
    })
    const linkResult = await service.rename({
      fromRelativePath: "link-source",
      toRelativePath: "link-destination",
      expectedRevision: linkSource.revision,
    })

    // Then: neither copy nor source retirement occurs and outside bytes remain unchanged.
    expect(secretResult).toMatchObject({ ok: false, error: { code: "PERMISSION_DENIED" } })
    expect(linkResult).toMatchObject({ ok: false, error: { code: "PERMISSION_DENIED" } })
    await expect(stat(join(base.root, "secret-destination")))
      .rejects.toMatchObject({ code: "ENOENT" })
    await expect(stat(join(base.root, "link-destination")))
      .rejects.toMatchObject({ code: "ENOENT" })
    expect(await readFile(join(base.trash, "outside.txt"), "utf8")).toBe("outside")
    expect(trashItem).not.toHaveBeenCalled()
  })

  it("preserves both directories when the source changes after copy", async () => {
    // Given: a selected directory with a mutation injected immediately after copy.
    const base = await fixture()
    const trashItem = vi.fn<() => Promise<void>>()
    const service = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [base.root] }),
      trashItem,
      afterCopy: async (kind, source) => {
        if (kind === "directory") await writeFile(join(source, "late.ts"), "late")
      },
    })
    await service.pick()
    const tree = await service.tree({ relativePath: "", maxDepth: 20 })
    const source = tree.ok
      ? tree.value.find((entry) => entry.relativePath === "src")
      : undefined
    expect(source).toBeDefined()
    if (source === undefined) return

    // When: post-copy source revision verification observes the injected mutation.
    const result = await service.rename({
      fromRelativePath: "src",
      toRelativePath: "source",
      expectedRevision: source.revision,
    })

    // Then: the operation conflicts, preserves both directories, and never trashes the source.
    expect(result).toMatchObject({ ok: false, error: { code: "CONFLICT" } })
    expect(await readFile(join(base.root, "src", "late.ts"), "utf8")).toBe("late")
    expect(await readFile(join(base.root, "source", "main.ts"), "utf8"))
      .toBe("export const value = 1\n")
    expect(trashItem).not.toHaveBeenCalled()
  })

  it("uses only the trash adapter and preserves source bytes when user trash fails", async () => {
    // Given: one selected file with success and failure OS-trash adapters.
    const base = await fixture()
    await base.service.pick()
    const loaded = await base.service.readFile({ relativePath: "src/main.ts" })
    expect(loaded.ok).toBe(true)
    if (!loaded.ok) return

    // When: confirmed user trash succeeds for one file and fails for another.
    await base.service.createFile({ relativePath: "src/failing.ts", content: "keep" })
    const failing = await base.service.readFile({ relativePath: "src/failing.ts" })
    expect(failing.ok).toBe(true)
    if (!failing.ok) return
    const success = await base.service.trash({
      relativePath: "src/main.ts",
      expectedRevision: loaded.value.revision,
      confirmed: true,
    })
    const failingService = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [base.root] }),
      trashItem: async () => {
        throw new Error("private trash failure")
      },
    })
    await failingService.pick()
    const failed = await failingService.trash({
      relativePath: "src/failing.ts",
      expectedRevision: failing.value.revision,
      confirmed: true,
    })

    // Then: success is recoverable from Trash and failure leaves the source untouched.
    expect(success).toMatchObject({ ok: true, value: { trashed: true } })
    expect(await readFile(join(base.trash, "main.ts"), "utf8"))
      .toBe("export const value = 1\n")
    expect(failed).toMatchObject({ ok: false, error: { code: "IO_ERROR" } })
    expect(await readFile(join(base.root, "src", "failing.ts"), "utf8")).toBe("keep")
  })

  it("owns one watcher and closes it idempotently on unwatch workspace change and dispose", async () => {
    // Given: a selected workspace with a close-counting native watcher substitute.
    const base = await fixture()
    let closes = 0
    const service = new WorkspaceService({
      showOpenDialog: async () => ({ canceled: false, filePaths: [base.root] }),
      trashItem: base.service.options.trashItem,
      watchFactory: () => ({
        close: () => {
          closes += 1
        },
      }),
    })
    await service.pick()

    // When: ownership, duplicate watch, repeated unwatch, re-pick, and disposal run in order.
    const first = await service.watch(7, () => undefined)
    const duplicate = await service.watch(7, () => undefined)
    expect(first.ok).toBe(true)
    if (!first.ok) return
    const stopped = await service.unwatch(7, first.value.watchId)
    const repeated = await service.unwatch(7, first.value.watchId)
    const second = await service.watch(7, () => undefined)
    await service.pick()
    const third = await service.watch(7, () => undefined)
    service.dispose()

    // Then: only one watcher exists at once and every owned close happens exactly once.
    expect(duplicate).toMatchObject({ ok: false, error: { code: "CONFLICT" } })
    expect(stopped).toMatchObject({ ok: true, value: { stopped: true } })
    expect(repeated).toMatchObject({ ok: true, value: { stopped: false } })
    expect(second.ok).toBe(true)
    expect(third.ok).toBe(true)
    expect(closes).toBe(3)
  })
})
