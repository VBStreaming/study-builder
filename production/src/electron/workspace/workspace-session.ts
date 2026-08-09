import { failure, success, type Result } from "../../shared/result.js"
import {
  workspaceError,
  WorkspaceStorageError,
  type WorkspaceError,
  type WorkspaceGrant,
  type WorkspacePicker,
  type WorkspaceSnapshot,
  type WorkspaceStore,
} from "../../shared/workspace-contracts.js"
import { canonicalizeWorkspacePath } from "./workspace-picker.js"

type WorkspaceSessionOptions = {
  readonly picker: WorkspacePicker
  readonly store: WorkspaceStore
}

function emptySnapshot(): WorkspaceSnapshot {
  return { id: null, name: null, lifecycle: "empty", message: null }
}

function missingSnapshot(): WorkspaceSnapshot {
  return {
    id: null,
    name: null,
    lifecycle: "missing",
    message: "이전에 선택한 작업공간을 찾을 수 없습니다. 폴더를 다시 선택해 주세요.",
  }
}

function storageFailure(error: WorkspaceStorageError): WorkspaceError {
  switch (error.code) {
    case "CORRUPT_STATE":
      return workspaceError("CORRUPT_STATE")
    case "IO_ERROR":
      return workspaceError("IO_ERROR")
    case "UNSUPPORTED_STATE":
      return workspaceError("UNSUPPORTED_STATE")
    default:
      return unreachable(error.code)
  }
}

function unreachable(value: never): never {
  throw new WorkspaceStorageError("IO_ERROR", `Unknown workspace storage error: ${String(value)}`)
}

export class WorkspaceSession {
  private grant: WorkspaceGrant | null = null
  private current: WorkspaceSnapshot = emptySnapshot()
  private closed = false

  constructor(private readonly options: WorkspaceSessionOptions) {}

  async pick(): Promise<Result<WorkspaceSnapshot, WorkspaceError>> {
    return this.pickFrom(this.options.picker)
  }

  async pickFrom(picker: WorkspacePicker): Promise<Result<WorkspaceSnapshot, WorkspaceError>> {
    if (this.closed) return failure(workspaceError("CLOSED"))
    let selected: string | null
    try {
      selected = await picker()
    } catch (error) {
      if (error instanceof Error) return failure(workspaceError("IO_ERROR"))
      throw error
    }
    if (selected === null) return failure(workspaceError("CANCELLED"))
    const grant = await canonicalizeWorkspacePath(selected)
    if (!grant.ok) return grant
    const persisted = await this.options.store.save(grant.value.canonicalRoot)
    if (!persisted.ok) return failure(storageFailure(persisted.error))
    this.activate(grant.value)
    return success(this.current)
  }

  async restore(): Promise<Result<WorkspaceSnapshot, WorkspaceError>> {
    if (this.closed) return failure(workspaceError("CLOSED"))
    const persisted = await this.options.store.load()
    if (!persisted.ok) {
      this.grant = null
      this.current = {
        id: null,
        name: null,
        lifecycle: "corrupt",
        message: storageFailure(persisted.error).message,
      }
      return failure(storageFailure(persisted.error))
    }
    if (persisted.value === null) {
      this.grant = null
      this.current = emptySnapshot()
      return success(this.current)
    }
    const grant = await canonicalizeWorkspacePath(persisted.value)
    if (!grant.ok) {
      if (grant.error.code === "NOT_FOUND") {
        this.grant = null
        this.current = missingSnapshot()
        return success(this.current)
      }
      this.grant = null
      this.current = {
        id: null,
        name: null,
        lifecycle: "corrupt",
        message: grant.error.message,
      }
      return grant
    }
    this.activate(grant.value)
    return success(this.current)
  }

  currentRoot(): string | null {
    return this.grant?.canonicalRoot ?? null
  }

  snapshot(): WorkspaceSnapshot {
    return this.current
  }

  close(): void {
    this.closed = true
    this.grant = null
    this.current = { id: null, name: null, lifecycle: "closed", message: null }
  }

  private activate(grant: WorkspaceGrant): void {
    this.grant = grant
    this.current = {
      id: grant.id,
      name: grant.name,
      lifecycle: "ready",
      message: null,
    }
  }
}
