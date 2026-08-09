import { randomUUID } from "node:crypto"
import { mkdir, open, readFile, rename, rm } from "node:fs/promises"
import { dirname, isAbsolute } from "node:path"
import { failure, success, type Result } from "../../shared/result.js"
import {
  WorkspaceStorageError,
  type WorkspaceStorageErrorCode,
  type WorkspaceStore,
} from "../../shared/workspace-contracts.js"

const SCHEMA_VERSION = 1

type JsonRecord = Readonly<Record<string, unknown>>
type ReadState =
  | { readonly kind: "missing" }
  | { readonly kind: "valid"; readonly path: string }
  | { readonly kind: "corrupt" }
  | { readonly kind: "unsupported" }

type JsonWorkspaceStoreOptions = {
  readonly filePath: string
  readonly clock?: () => Date
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error && typeof error.code === "string"
}

function isPersistedWorkspace(value: unknown): value is { readonly path: string } {
  if (!isRecord(value)) return false
  return Object.keys(value).length === 2
    && value["schemaVersion"] === SCHEMA_VERSION
    && typeof value["path"] === "string"
    && value["path"].length > 0
    && isAbsolute(value["path"])
}

function parseState(source: string): ReadState {
  let decoded: unknown
  try {
    decoded = JSON.parse(source)
  } catch (error) {
    if (error instanceof SyntaxError) return { kind: "corrupt" }
    throw error
  }
  if (!isRecord(decoded)) return { kind: "corrupt" }
  if (decoded["schemaVersion"] !== SCHEMA_VERSION) return { kind: "unsupported" }
  return isPersistedWorkspace(decoded)
    ? { kind: "valid", path: decoded["path"] }
    : { kind: "corrupt" }
}

export class JsonWorkspaceStore implements WorkspaceStore {
  readonly backupPath: string
  private readonly clock: () => Date

  constructor(private readonly options: JsonWorkspaceStoreOptions) {
    this.backupPath = `${options.filePath}.bak`
    this.clock = options.clock ?? (() => new Date())
  }

  async load(): Promise<Result<string | null, WorkspaceStorageError>> {
    try {
      const primary = await this.read(this.options.filePath)
      if (primary.kind === "valid") return success(primary.path)
      if (primary.kind === "unsupported") return failure(this.storageError("UNSUPPORTED_STATE"))
      if (primary.kind === "missing") return success(null)
      await this.preserveCorrupt(this.options.filePath)

      const backup = await this.read(this.backupPath)
      if (backup.kind === "valid") {
        await this.writeAtomic(backup.path)
        return success(backup.path)
      }
      if (backup.kind === "missing") return failure(this.storageError("CORRUPT_STATE"))
      if (backup.kind === "unsupported") return failure(this.storageError("UNSUPPORTED_STATE"))
      await this.preserveCorrupt(this.backupPath)
      return failure(this.storageError("CORRUPT_STATE"))
    } catch (error) {
      if (error instanceof WorkspaceStorageError) return failure(error)
      throw error
    }
  }

  async save(canonicalRoot: string): Promise<Result<null, WorkspaceStorageError>> {
    if (!isAbsolute(canonicalRoot)) {
      return failure(this.storageError("IO_ERROR"))
    }
    try {
      const primary = await this.read(this.options.filePath)
      if (primary.kind === "valid") await this.rotatePrimary()
      if (primary.kind === "corrupt") await this.preserveCorrupt(this.options.filePath)
      if (primary.kind === "unsupported") return failure(this.storageError("UNSUPPORTED_STATE"))
      await this.writeAtomic(canonicalRoot)
      return success(null)
    } catch (error) {
      if (error instanceof WorkspaceStorageError) return failure(error)
      throw error
    }
  }

  private async read(filePath: string): Promise<ReadState> {
    let source: string
    try {
      source = await readFile(filePath, "utf8")
    } catch (error) {
      if (isNodeError(error) && error.code === "ENOENT") return { kind: "missing" }
      if (error instanceof Error) {
        throw new WorkspaceStorageError("IO_ERROR", "workspace state read failed", { cause: error })
      }
      throw error
    }
    return parseState(source)
  }

  private async rotatePrimary(): Promise<void> {
    try {
      await rename(this.options.filePath, this.backupPath)
    } catch (error) {
      throw this.storageErrorFrom(error, "IO_ERROR")
    }
  }

  private async preserveCorrupt(filePath: string): Promise<void> {
    try {
      await rename(
        filePath,
        `${filePath}.corrupt-${this.clock().toISOString().replaceAll(":", "-")}-${randomUUID()}`,
      )
    } catch (error) {
      if (isNodeError(error) && error.code === "ENOENT") return
      throw this.storageErrorFrom(error, "IO_ERROR")
    }
  }

  private async writeAtomic(canonicalRoot: string): Promise<void> {
    await mkdir(dirname(this.options.filePath), { recursive: true, mode: 0o700 })
    const temporaryPath = `${this.options.filePath}.${randomUUID()}.tmp`
    try {
      const handle = await open(temporaryPath, "wx", 0o600)
      try {
        await handle.writeFile(`${JSON.stringify({ schemaVersion: SCHEMA_VERSION, path: canonicalRoot }, null, 2)}\n`, "utf8")
        await handle.sync()
      } finally {
        await handle.close()
      }
      await rename(temporaryPath, this.options.filePath)
    } catch (error) {
      await rm(temporaryPath, { force: true })
      throw this.storageErrorFrom(error, "IO_ERROR")
    }
  }

  private storageError(code: WorkspaceStorageErrorCode): WorkspaceStorageError {
    return new WorkspaceStorageError(code, `workspace storage ${code.toLowerCase()}`)
  }

  private storageErrorFrom(error: unknown, code: WorkspaceStorageErrorCode): WorkspaceStorageError {
    return error instanceof WorkspaceStorageError
      ? error
      : new WorkspaceStorageError(code, `workspace storage ${code.toLowerCase()}`, { cause: error })
  }
}
