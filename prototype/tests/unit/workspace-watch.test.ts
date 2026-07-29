import { EventEmitter } from "node:events"
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WorkspaceWatcher } from "../../electron/workspace/workspace-watch.js"

const roots: string[] = []

afterEach(async () => {
  vi.useRealTimers()
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })))
})

describe("WorkspaceWatcher", () => {
  it("debounces bounded relative events and closes idempotently", async () => {
    // Given: one canonical root and a controllable native watcher.
    vi.useFakeTimers()
    const root = await mkdtemp(join(tmpdir(), "study-builder-watch-"))
    roots.push(root)
    class NativeWatcher extends EventEmitter {
      readonly close = vi.fn()
    }
    const native = new NativeWatcher()
    const batches: unknown[] = []
    const watcher = new WorkspaceWatcher({
      grant: { canonicalRoot: root, displayName: "workspace" },
      watchId: "watch_1",
      watchFactory: (_path, _options, listener) => {
        native.on("change", listener)
        return native
      },
      emit: (event) => batches.push(event),
    })
    await watcher.start()
    await writeFile(join(root, "one.ts"), "one")

    // When: duplicate, missing, and unsafe native events arrive before debounce.
    native.emit("change", "change", "one.ts")
    native.emit("change", "change", "one.ts")
    native.emit("change", "rename", "../outside")
    await vi.advanceTimersByTimeAsync(99)
    expect(batches).toHaveLength(0)
    await watcher.flush()
    watcher.close()
    watcher.close()

    // Then: one validated relative change is emitted and native cleanup runs once.
    expect(batches).toHaveLength(1)
    expect(batches[0]).toMatchObject({
      watchId: "watch_1",
      sequence: 0,
      changes: [{ kind: "changed", relativePath: "one.ts" }],
    })
    expect(native.close).toHaveBeenCalledTimes(1)
  })

  it("suppresses symlink-parent and missing-parent native event paths", async () => {
    // Given: a Workspace symlink to an outside directory and a controllable native watcher.
    const root = await mkdtemp(join(tmpdir(), "study-builder-watch-"))
    const outside = await mkdtemp(join(tmpdir(), "study-builder-watch-outside-"))
    roots.push(root, outside)
    await writeFile(join(outside, "secret.txt"), "outside")
    await symlink(outside, join(root, "link"))
    await mkdir(join(root, "safe"))
    class NativeWatcher extends EventEmitter {
      readonly close = vi.fn()
    }
    const native = new NativeWatcher()
    const batches: Array<{
      readonly changes: readonly { readonly relativePath: string }[]
    }> = []
    const watcher = new WorkspaceWatcher({
      grant: { canonicalRoot: root, displayName: "workspace" },
      watchId: "watch_secure",
      watchFactory: (_path, _options, listener) => {
        native.on("change", listener)
        return native
      },
      emit: (event) => batches.push(event),
    })
    await watcher.start()

    // When: native events claim a file below a symlink, a missing parent, and a safe removed leaf.
    native.emit("change", "change", "link/secret.txt")
    native.emit("change", "rename", "missing/secret.txt")
    native.emit("change", "rename", "safe/removed.ts")
    await watcher.flush()
    watcher.close()

    // Then: only the missing leaf below a canonical in-grant parent is emitted.
    expect(batches).toHaveLength(1)
    expect(batches[0]?.changes).toEqual([
      { kind: "removed", relativePath: join("safe", "removed.ts") },
    ])
  })
})
