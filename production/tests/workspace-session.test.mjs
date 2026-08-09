import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, readdir, rename, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { basename, join } from "node:path"
import { test } from "node:test"

import { JsonWorkspaceStore } from "../dist/electron/persistence/workspace-store.js"
import { FileSystemService } from "../dist/electron/workspace/filesystem-service.js"
import { TerminalService } from "../dist/electron/terminal/terminal-service.js"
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

async function filesystem(root, workspaceName = "project") {
  const workspace = await project(root, workspaceName)
  const trash = join(root, "trash")
  await mkdir(trash, { recursive: true })
  return {
    workspace,
    trash,
    service: new FileSystemService(
      { currentRoot: () => workspace },
      async (path) => rename(path, join(trash, basename(path))),
    ),
  }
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

test("performs generic filesystem CRUD with revision checks and trash delegation", async () => {
  const { root } = await sandbox()
  try {
    const { service, trash, workspace } = await filesystem(root)
    const directory = await service.createDirectory("src")
    assert.equal(directory.ok, true)
    const created = await service.createFile("src/app.txt", "one")
    assert.equal(created.ok, true)
    if (!created.ok) return

    const listed = await service.list()
    assert.equal(listed.ok, true)
    if (!listed.ok) return
    assert.equal(listed.value.some((entry) => entry.relativePath === "src/app.txt"), true)

    const read = await service.read("src/app.txt")
    assert.equal(read.ok, true)
    if (!read.ok) return
    assert.equal(read.value.content, "one")

    const written = await service.write({
      relativePath: "src/app.txt",
      content: "two",
      expectedRevision: read.value.revision,
    })
    assert.equal(written.ok, true)
    const stale = await service.write({
      relativePath: "src/app.txt",
      content: "three",
      expectedRevision: read.value.revision,
    })
    assert.deepEqual(stale, {
      ok: false,
      error: {
        code: "CONFLICT",
        message: "파일이 외부에서 변경되었습니다. 다시 읽어 주세요.",
        retryable: true,
      },
    })

    const current = await service.read("src/app.txt")
    assert.equal(current.ok, true)
    if (!current.ok) return
    const moved = await service.rename({
      fromRelativePath: "src/app.txt",
      toRelativePath: "src/main.txt",
      expectedRevision: current.value.revision,
    })
    assert.equal(moved.ok, true)
    if (!moved.ok) return
    const trashed = await service.trash({
      relativePath: "src/main.txt",
      expectedRevision: moved.value.revision,
      confirmed: true,
    })
    assert.deepEqual(trashed, { ok: true, value: { relativePath: "src/main.txt", trashed: true } })
    assert.equal(await readFile(join(trash, "main.txt"), "utf8"), "two")
    assert.equal(await readFile(join(workspace, "package.json"), "utf8"), "{\"name\":\"generic-project\"}\n")
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("blocks traversal, symlink escape, sensitive files, and binary content", async () => {
  const { root } = await sandbox()
  const outside = await project(root, "outside")
  try {
    const { service, workspace } = await filesystem(root, "safe-project")
    await service.createFile(".env", "TOKEN=hidden")
    await service.createFile("image.bin", "\0binary")
    await symlink(outside, join(workspace, "linked"), "dir")

    assert.equal((await service.createFile("../escape.txt", "no")).error.code, "INVALID_PATH")
    assert.equal((await service.read(".env")).error.code, "SENSITIVE_FILE")
    assert.equal((await service.read("image.bin")).error.code, "BINARY_FILE")
    assert.equal((await service.list("linked")).error.code, "PERMISSION_DENIED")
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("requires a workspace and rejects mutations after close", async () => {
  const service = new FileSystemService({ currentRoot: () => null }, async () => {})
  assert.equal((await service.list()).error.code, "WORKSPACE_REQUIRED")
  service.close()
  assert.equal((await service.list()).error.code, "CLOSED")
})

test("watches external create, change, and remove events and stops cleanly", async () => {
  const { root } = await sandbox()
  try {
    const { service, workspace } = await filesystem(root, "watched-project")
    const changes = []
    const watching = await service.watch((change) => changes.push(change))
    assert.equal(watching.ok, true)
    if (!watching.ok) return

    const waitFor = async (kind, relativePath) => {
      const started = Date.now()
      while (!changes.some((change) => change.kind === kind && change.relativePath === relativePath)) {
        if (Date.now() - started > 3000) throw new Error(`watch event timeout: ${kind} ${relativePath}`)
        await new Promise((resolve) => setTimeout(resolve, 10))
      }
    }

    await writeFile(join(workspace, "external.txt"), "one")
    await waitFor("created", "external.txt")
    await writeFile(join(workspace, "external.txt"), "two")
    await waitFor("changed", "external.txt")
    await rm(join(workspace, "external.txt"))
    await waitFor("removed", "external.txt")
    watching.value.stop()
    service.close()
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("runs an interactive PTY in the selected workspace and handles resize and exit", async () => {
  const { root } = await sandbox()
  try {
    const { workspace } = await filesystem(root, "terminal-project")
    const output = []
    let exited = false
    const service = new TerminalService({ currentRoot: () => workspace })
    const opened = service.open(
      { cols: 80, rows: 24 },
      (data) => output.push(data),
      () => { exited = true },
    )
    assert.equal(opened.ok, true)
    if (!opened.ok) return
    assert.equal(opened.value.state, "running")
    assert.equal(service.resize({ cols: 100, rows: 30 }).ok, true)
    assert.equal(service.write("node -e \"console.log(process.cwd())\"\n").ok, true)

    const started = Date.now()
    while (!output.join("").includes(workspace)) {
      if (Date.now() - started > 3000) throw new Error("PTY output timeout")
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    assert.equal(service.write("exit\n").ok, true)
    const exitStarted = Date.now()
    while (!exited) {
      if (Date.now() - exitStarted > 3000) throw new Error("PTY exit timeout")
      await new Promise((resolve) => setTimeout(resolve, 10))
    }
    assert.equal(service.write("after-exit\n").error.code, "CLOSED")
    service.close()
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
