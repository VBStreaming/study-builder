import assert from "node:assert/strict"
import { watch as watchDirectory } from "node:fs"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"

import { startWorkspaceWatch } from "../dist/electron/workspace/workspace-watcher.js"

test("notifies the listener with a recoverable error when a native watcher loses its workspace root", async () => {
  const root = await mkdtemp(join(tmpdir(), "study-builder-watcher-error-"))
  const probe = watchDirectory(root, { persistent: false }, () => {})
  const watcherPrototype = Object.getPrototypeOf(probe)
  const originalOn = watcherPrototype.on
  let watchedRoot
  let handle
  probe.close()

  watcherPrototype.on = function on(event, listener) {
    if (event === "error") watchedRoot = this
    return originalOn.call(this, event, listener)
  }

  try {
    // Given: a workspace root with the production native watcher registered.
    const changes = []
    const watching = await startWorkspaceWatch(root, (change) => changes.push(change))
    assert.equal(watching.ok, true)
    if (!watching.ok) return
    handle = watching.value
    assert.notEqual(watchedRoot, undefined)

    // When: the watched root disappears and the native watcher reports that failure.
    await rm(root, { recursive: true, force: true })
    watchedRoot.emit("error", new Error("Workspace root is no longer available"))

    // Then: consumers receive a recoverable, actionable workspace-change event.
    assert.deepEqual(changes.find((change) => change.kind === "error"), {
      kind: "error",
      message: "Workspace root is no longer available",
      recoverable: true,
    })
  } finally {
    handle?.stop()
    watcherPrototype.on = originalOn
    await rm(root, { recursive: true, force: true })
  }
})
