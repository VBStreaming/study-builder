import { EventEmitter } from "node:events"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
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
      canonicalRoot: root,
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
})
