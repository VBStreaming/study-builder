import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, join } from "node:path"
import { test } from "node:test"

import { JsonWorkspaceStore } from "../dist/electron/persistence/workspace-store.js"
import { WorkspaceSession } from "../dist/electron/workspace/workspace-session.js"

async function sandbox() {
  const root = await mkdtemp(join(tmpdir(), "study-builder-production-"))
  const stateFile = join(root, "user-data", "recent-workspace.json")
  return { root, stateFile }
}

async function project(root, name) {
  const directory = join(root, name)
  await mkdir(directory, { recursive: true })
  await writeFile(join(directory, "package.json"), "{\"name\":\"generic-project\"}\n")
  return directory
}

function store(filePath) {
  return new JsonWorkspaceStore({ filePath })
}

test("restores an empty session when no workspace has been selected", async () => {
  const { root, stateFile } = await sandbox()
  try {
    const restored = await new WorkspaceSession({
      picker: async () => null,
      store: store(stateFile),
    }).restore()
    assert.deepEqual(restored, {
      ok: true,
      value: { id: null, name: null, lifecycle: "empty", message: null },
    })
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("picks and restores an arbitrary project without exposing its absolute path", async () => {
  const { root, stateFile } = await sandbox()
  const workspace = await project(root, "node-project")
  try {
    const first = new WorkspaceSession({
      picker: async () => workspace,
      store: store(stateFile),
    })

    const picked = await first.pick()
    assert.equal(picked.ok, true)
    if (!picked.ok) return
    assert.equal(picked.value.lifecycle, "ready")
    assert.equal(picked.value.name, basename(workspace))
    assert.match(picked.value.id ?? "", /^[a-f0-9]{32}$/u)
    assert.equal(JSON.stringify(picked.value).includes(root), false)
    assert.equal(first.currentRoot(), workspace)

    const restarted = new WorkspaceSession({
      picker: async () => null,
      store: store(stateFile),
    })
    const restored = await restarted.restore()
    assert.equal(restored.ok, true)
    if (!restored.ok) return
    assert.deepEqual(restored.value, picked.value)
    assert.equal(restarted.currentRoot(), workspace)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("reports a missing workspace instead of silently returning empty state", async () => {
  const { root, stateFile } = await sandbox()
  const workspace = await project(root, "moved-project")
  try {
    const initial = new WorkspaceSession({ picker: async () => workspace, store: store(stateFile) })
    assert.equal((await initial.pick()).ok, true)
    await rm(workspace, { recursive: true, force: true })

    const restarted = new WorkspaceSession({ picker: async () => null, store: store(stateFile) })
    const restored = await restarted.restore()
    assert.equal(restored.ok, true)
    if (!restored.ok) return
    assert.equal(restored.value.lifecycle, "missing")
    assert.equal(restarted.currentRoot(), null)
    assert.doesNotMatch(JSON.stringify(restored.value), /moved-project/u)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("preserves corrupt primary state and reports a typed restore error", async () => {
  const { root, stateFile } = await sandbox()
  try {
    await mkdir(join(root, "user-data"), { recursive: true })
    await writeFile(stateFile, "not-json\n")

    const restored = await new WorkspaceSession({
      picker: async () => null,
      store: store(stateFile),
    }).restore()
    assert.deepEqual(restored, {
      ok: false,
      error: {
        code: "CORRUPT_STATE",
        message: "최근 작업공간 기록을 읽지 못했습니다. 다시 선택해 주세요.",
        retryable: false,
      },
    })
    const files = await readdir(join(root, "user-data"))
    assert.equal(files.some((file) => file.startsWith("recent-workspace.json.corrupt-")), true)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("recovers the last valid backup after primary corruption", async () => {
  const { root, stateFile } = await sandbox()
  const first = await project(root, "first-project")
  const second = await project(root, "second-project")
  try {
    const workspaceStore = store(stateFile)
    await workspaceStore.save(first)
    await workspaceStore.save(second)
    await writeFile(stateFile, "broken\n")

    const recovered = await workspaceStore.load()
    assert.deepEqual(recovered, { ok: true, value: first })
    assert.equal(await readFile(join(root, "user-data", "recent-workspace.json"), "utf8"), `${JSON.stringify({ schemaVersion: 1, path: first }, null, 2)}\n`)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("rejects symlink roots and picker cancellation without changing the active session", async () => {
  const { root, stateFile } = await sandbox()
  const workspace = await project(root, "real-project")
  const link = join(root, "linked-project")
  try {
    await symlink(workspace, link, "dir")
    const session = new WorkspaceSession({ picker: async () => workspace, store: store(stateFile) })
    assert.equal((await session.pick()).ok, true)

    const denied = await session.pickFrom(async () => link)
    assert.deepEqual(denied, {
      ok: false,
      error: {
        code: "PERMISSION_DENIED",
        message: "작업공간 접근이 허용되지 않았습니다.",
        retryable: false,
      },
    })
    assert.equal(session.currentRoot(), workspace)

    const cancelled = await session.pickFrom(async () => null)
    assert.deepEqual(cancelled, {
      ok: false,
      error: {
        code: "CANCELLED",
        message: "작업공간 선택을 취소했습니다.",
        retryable: false,
      },
    })
    assert.equal(session.currentRoot(), workspace)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
