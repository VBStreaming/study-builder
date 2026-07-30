import { createHash, randomUUID } from "node:crypto"
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises"
import { dirname } from "node:path"
import type { IpcResult } from "../ipc/errors.js"
import { failure } from "../ipc/errors.js"
import {
  createWorkspaceDirectory,
  createWorkspaceFile,
  listWorkspaceTree,
  readWorkspaceFile,
  trashWorkspaceEntry,
  writeWorkspaceFile,
} from "./workspace-files.js"
import type { WorkspaceTreeEntry } from "./workspace-files.js"
import { grantWorkspacePath, pickWorkspace } from "./workspace-picker.js"
import type { NativeDirectoryPicker } from "./workspace-picker.js"
import type { WorkspaceGrant } from "./workspace-policy.js"
import {
  renameWorkspaceEntry,
  type WorkspaceRenameInput,
} from "./workspace-rename.js"
import {
  WorkspaceWatcher,
  type WorkspaceDidChangeEvent,
  type WorkspaceWatchFactory,
} from "./workspace-watch.js"

type WorkspaceServiceOptions = {
  readonly showOpenDialog: NativeDirectoryPicker
  readonly trashItem: (path: string) => Promise<void>
  readonly watchFactory?: WorkspaceWatchFactory
  readonly afterCopy?: (
    kind: "file" | "directory",
    source: string,
    destination: string,
  ) => Promise<void>
  readonly copyFileExclusive?: (source: string, destination: string) => Promise<void>
  readonly copyDirectoryExclusive?: (source: string, destination: string) => Promise<void>
  readonly retireFile?: (source: string) => Promise<void>
  readonly recentWorkspaceFile?: string
}

type ActiveWatch = {
  readonly ownerId: number
  readonly watchId: string
  readonly watcher: WorkspaceWatcher
}

export class WorkspaceService {
  readonly options: WorkspaceServiceOptions
  readonly stoppedWatchKeys = new Set<string>()
  grant: WorkspaceGrant | null = null
  grantId: string | null = null
  activeWatch: ActiveWatch | null = null

  constructor(options: WorkspaceServiceOptions) {
    this.options = options
  }

  currentRoot(): string | null {
    return this.grant?.canonicalRoot ?? null
  }

  async pick(): Promise<IpcResult<{
    readonly id: string
    readonly name: string
    readonly rootName: string
  } | null>> {
    const selected = await pickWorkspace(this.options.showOpenDialog)
    if (!selected.ok) return selected
    if (selected.value === null) return { ok: true, value: null }
    await this.remember(selected.value.canonicalRoot)
    return this.activate(selected.value)
  }

  async restore(): Promise<IpcResult<{
    readonly id: string
    readonly name: string
    readonly rootName: string
  } | null>> {
    const file = this.options.recentWorkspaceFile
    if (file === undefined) return { ok: true, value: null }
    try {
      const parsed: unknown = JSON.parse(await readFile(file, "utf8"))
      if (
        typeof parsed !== "object"
        || parsed === null
        || Array.isArray(parsed)
        || Object.keys(parsed).length !== 1
        || !("path" in parsed)
        || typeof parsed.path !== "string"
      ) {
        return { ok: true, value: null }
      }
      const granted = await grantWorkspacePath(parsed.path)
      return granted.ok ? this.activate(granted.value) : { ok: true, value: null }
    } catch (error) {
      if (
        error instanceof Error
        && "code" in error
        && error.code === "ENOENT"
      ) {
        return { ok: true, value: null }
      }
      return { ok: true, value: null }
    }
  }

  private activate(selected: WorkspaceGrant): IpcResult<{
    readonly id: string
    readonly name: string
    readonly rootName: string
  }> {
    this.stopActiveWatch()
    this.grant = selected
    this.grantId = createHash("sha256")
      .update(selected.canonicalRoot)
      .digest("hex")
    return {
      ok: true,
      value: {
        id: this.grantId,
        name: selected.displayName,
        rootName: selected.displayName,
      },
    }
  }

  private async remember(canonicalRoot: string): Promise<void> {
    const file = this.options.recentWorkspaceFile
    if (file === undefined) return
    const temporary = `${file}.${randomUUID()}.tmp`
    try {
      await mkdir(dirname(file), { recursive: true })
      await writeFile(temporary, JSON.stringify({ path: canonicalRoot }), {
        encoding: "utf8",
        mode: 0o600,
      })
      await rename(temporary, file)
    } catch {
      // A recent-folder shortcut must never block the currently approved workspace.
      await rm(temporary, { force: true }).catch(() => undefined)
    }
  }

  async tree(input: {
    readonly relativePath: string
    readonly maxDepth: 20
  }): Promise<IpcResult<readonly WorkspaceTreeEntry[]>> {
    return this.grant === null
      ? failure("PERMISSION_DENIED")
      : listWorkspaceTree(this.grant, input.relativePath)
  }

  async readFile(input: {
    readonly relativePath: string
  }): Promise<IpcResult<{
    readonly relativePath: string
    readonly content: string
    readonly revision: number
  }>> {
    return this.grant === null
      ? failure("PERMISSION_DENIED")
      : readWorkspaceFile(this.grant, input.relativePath)
  }

  async createFile(input: {
    readonly relativePath: string
    readonly content?: string
  }): Promise<IpcResult<{ readonly relativePath: string; readonly revision: number }>> {
    return this.grant === null
      ? failure("PERMISSION_DENIED")
      : createWorkspaceFile(this.grant, input.relativePath, input.content ?? "")
  }

  async writeFile(input: {
    readonly relativePath: string
    readonly content: string
    readonly expectedRevision: number
    readonly confirmed: true
  }): Promise<IpcResult<{ readonly relativePath: string; readonly revision: number }>> {
    return this.grant === null
      ? failure("PERMISSION_DENIED")
      : writeWorkspaceFile(this.grant, input)
  }

  async createDirectory(input: {
    readonly relativePath: string
  }): Promise<IpcResult<{ readonly relativePath: string; readonly revision: number }>> {
    return this.grant === null
      ? failure("PERMISSION_DENIED")
      : createWorkspaceDirectory(this.grant, input.relativePath)
  }

  async rename(input: WorkspaceRenameInput): Promise<IpcResult<{
    readonly fromRelativePath: string
    readonly relativePath: string
    readonly revision: number
  }>> {
    return this.grant === null
      ? failure("PERMISSION_DENIED")
      : renameWorkspaceEntry(this.grant, input, this.options)
  }

  async trash(input: {
    readonly relativePath: string
    readonly expectedRevision: number
    readonly confirmed: true
  }): Promise<IpcResult<{ readonly relativePath: string; readonly trashed: true }>> {
    return this.grant === null
      ? failure("PERMISSION_DENIED")
      : trashWorkspaceEntry(this.grant, input, this.options.trashItem)
  }

  async watch(
    ownerId: number,
    emit: (event: WorkspaceDidChangeEvent) => void,
  ): Promise<IpcResult<{ readonly watchId: string }>> {
    if (this.grant === null) return failure("PERMISSION_DENIED")
    if (this.activeWatch !== null) return failure("CONFLICT")
    const watchId = randomUUID()
    const watcher = new WorkspaceWatcher({
      grant: this.grant,
      watchId,
      emit,
      ...(this.options.watchFactory === undefined
        ? {}
        : { watchFactory: this.options.watchFactory }),
    })
    try {
      await watcher.start()
      this.activeWatch = { ownerId, watchId, watcher }
      return { ok: true, value: { watchId } }
    } catch (error) {
      watcher.close()
      if (error instanceof Error) return failure("UNAVAILABLE")
      throw error
    }
  }

  async unwatch(
    ownerId: number,
    watchId: string,
  ): Promise<IpcResult<{ readonly watchId: string; readonly stopped: boolean }>> {
    const key = `${ownerId}:${watchId}`
    if (this.stoppedWatchKeys.has(key)) {
      return { ok: true, value: { watchId, stopped: false } }
    }
    const active = this.activeWatch
    if (active === null || active.ownerId !== ownerId || active.watchId !== watchId) {
      return failure("PERMISSION_DENIED")
    }
    active.watcher.close()
    this.activeWatch = null
    this.stoppedWatchKeys.add(key)
    return { ok: true, value: { watchId, stopped: true } }
  }

  dispose(): void {
    this.stopActiveWatch()
  }

  private stopActiveWatch(): void {
    if (this.activeWatch === null) return
    this.activeWatch.watcher.close()
    this.stoppedWatchKeys.add(
      `${this.activeWatch.ownerId}:${this.activeWatch.watchId}`,
    )
    this.activeWatch = null
  }
}
