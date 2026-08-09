import { createHash, randomUUID } from "node:crypto"
import {
  mkdir,
  open,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  lstat,
} from "node:fs/promises"
import { dirname, join } from "node:path"
import { TextDecoder } from "node:util"
import { failure, success, type Result } from "../../shared/result.js"
import {
  type FileContent,
  type FileMutation,
  type FileSystemEntry,
  type FileSystemError,
  type RenameMutation,
  type TrashItem,
  type WorkspaceRootProvider,
  type WorkspaceChangeListener,
  type WorkspaceWatchHandle,
} from "../../shared/filesystem-contracts.js"
import { workspaceGrant, workspaceDestination, existingWorkspacePath, filesystemError, parseRelativePath, sensitiveFile } from "./path-policy.js"
import { startWorkspaceWatch } from "./workspace-watcher.js"

const MAX_FILE_BYTES = 2 * 1024 * 1024
const MAX_TREE_ENTRIES = 5000
const MAX_TREE_DEPTH = 12

type WriteInput = {
  readonly relativePath: string
  readonly content: string
  readonly expectedRevision: string
}

type RenameInput = {
  readonly fromRelativePath: string
  readonly toRelativePath: string
  readonly expectedRevision: string
}

type TrashInput = {
  readonly relativePath: string
  readonly expectedRevision: string
  readonly confirmed: boolean
}

function isNodeError(error: unknown, code?: string): error is NodeJS.ErrnoException {
  return error instanceof Error
    && "code" in error
    && typeof error.code === "string"
    && (code === undefined || error.code === code)
}

function fromError(error: unknown): FileSystemError {
  if (isNodeError(error, "ENOENT")) return filesystemError("NOT_FOUND")
  if (isNodeError(error, "ENOTDIR")) return filesystemError("NOT_DIRECTORY")
  if (isNodeError(error, "EEXIST")) return filesystemError("CONFLICT")
  if (isNodeError(error, "EACCES") || isNodeError(error, "EPERM")) return filesystemError("PERMISSION_DENIED")
  return filesystemError("IO_ERROR")
}

function contentBytes(content: string): Uint8Array {
  return Buffer.from(content, "utf8")
}

function validContent(content: string): Result<Uint8Array, FileSystemError> {
  const bytes = contentBytes(content)
  return bytes.byteLength <= MAX_FILE_BYTES
    ? success(bytes)
    : failure(filesystemError("TOO_LARGE"))
}

async function revisionFor(path: string): Promise<string> {
  const information = await stat(path)
  if (information.isDirectory()) return `directory:${information.mtimeMs}`
  if (information.size > MAX_FILE_BYTES) return `large:${information.size}:${information.mtimeMs}`
  const bytes = await readFile(path)
  return createHash("sha256").update(bytes).digest("hex")
}

async function writeAtomic(path: string, content: Uint8Array, mode: number): Promise<void> {
  const temporaryPath = join(dirname(path), `.${randomUUID()}.tmp`)
  try {
    const handle = await open(temporaryPath, "wx", mode & 0o777)
    try {
      await handle.writeFile(content)
      await handle.sync()
    } finally {
      await handle.close()
    }
    await rename(temporaryPath, path)
  } finally {
    await rm(temporaryPath, { force: true })
  }
}

export class FileSystemService {
  private closed = false
  private watchHandle: WorkspaceWatchHandle | null = null

  constructor(
    private readonly rootProvider: WorkspaceRootProvider,
    private readonly trashItem: TrashItem,
  ) {}

  async list(relativePath = ""): Promise<Result<readonly FileSystemEntry[], FileSystemError>> {
    const grant = this.grant()
    if (!grant.ok) return grant
    const directory = await existingWorkspacePath(grant.value, relativePath)
    if (!directory.ok) return directory
    try {
      if (!(await lstat(directory.value)).isDirectory()) return failure(filesystemError("NOT_DIRECTORY"))
      const entries: FileSystemEntry[] = []
      const visit = async (path: string, parent: string, depth: number): Promise<void> => {
        if (depth > MAX_TREE_DEPTH) return
        const children = await readdir(path, { withFileTypes: true })
        children.sort((left, right) => {
          if (left.isDirectory() !== right.isDirectory()) return left.isDirectory() ? -1 : 1
          return left.name.localeCompare(right.name)
        })
        for (const child of children) {
          if (entries.length >= MAX_TREE_ENTRIES) return
          if (!child.isFile() && !child.isDirectory()) continue
          const childRelative = parent === "" ? child.name : `${parent}/${child.name}`
          const childPath = join(path, child.name)
          entries.push({
            relativePath: childRelative,
            name: child.name,
            kind: child.isDirectory() ? "directory" : "file",
            revision: child.isDirectory() || !sensitiveFile(childRelative)
              ? await revisionFor(childPath)
              : null,
            size: (await stat(childPath)).size,
          })
          if (child.isDirectory()) await visit(childPath, childRelative, depth + 1)
        }
      }
      await visit(directory.value, relativePath, 0)
      return success(entries)
    } catch (error) {
      return failure(fromError(error))
    }
  }

  async read(relativePath: string): Promise<Result<FileContent, FileSystemError>> {
    const parsed = parseRelativePath(relativePath)
    if (!parsed.ok) return parsed
    if (sensitiveFile(parsed.value)) return failure(filesystemError("SENSITIVE_FILE"))
    const grant = this.grant()
    if (!grant.ok) return grant
    const file = await existingWorkspacePath(grant.value, parsed.value)
    if (!file.ok) return file
    try {
      const information = await lstat(file.value)
      if (!information.isFile()) return failure(filesystemError("NOT_FOUND"))
      if (information.size > MAX_FILE_BYTES) return failure(filesystemError("TOO_LARGE"))
      const bytes = await readFile(file.value)
      if (bytes.includes(0)) return failure(filesystemError("BINARY_FILE"))
      let content: string
      try {
        content = new TextDecoder("utf-8", { fatal: true }).decode(bytes)
      } catch (error) {
        if (error instanceof TypeError) return failure(filesystemError("BINARY_FILE"))
        throw error
      }
      return success({ relativePath: parsed.value, content, revision: createHash("sha256").update(bytes).digest("hex") })
    } catch (error) {
      return failure(fromError(error))
    }
  }

  async createFile(relativePath: string, content = ""): Promise<Result<FileMutation, FileSystemError>> {
    const bytes = validContent(content)
    if (!bytes.ok) return bytes
    const destination = await this.destination(relativePath)
    if (!destination.ok) return destination
    try {
      await lstat(destination.value.path)
      return failure(filesystemError("CONFLICT"))
    } catch (error) {
      if (!isNodeError(error, "ENOENT")) return failure(fromError(error))
    }
    try {
      const handle = await open(destination.value.path, "wx", 0o600)
      try {
        await handle.writeFile(bytes.value)
        await handle.sync()
      } finally {
        await handle.close()
      }
      return success({ relativePath: destination.value.relativePath, revision: await revisionFor(destination.value.path) })
    } catch (error) {
      return failure(fromError(error))
    }
  }

  async createDirectory(relativePath: string): Promise<Result<FileMutation, FileSystemError>> {
    const destination = await this.destination(relativePath)
    if (!destination.ok) return destination
    try {
      await mkdir(destination.value.path, { mode: 0o700 })
      return success({ relativePath: destination.value.relativePath, revision: await revisionFor(destination.value.path) })
    } catch (error) {
      return failure(fromError(error))
    }
  }

  async write(input: WriteInput): Promise<Result<FileMutation, FileSystemError>> {
    const parsed = parseRelativePath(input.relativePath)
    if (!parsed.ok) return parsed
    if (sensitiveFile(parsed.value)) return failure(filesystemError("SENSITIVE_FILE"))
    const bytes = validContent(input.content)
    if (!bytes.ok) return bytes
    const grant = this.grant()
    if (!grant.ok) return grant
    const current = await existingWorkspacePath(grant.value, parsed.value)
    if (!current.ok) return current
    try {
      const information = await lstat(current.value)
      if (!information.isFile()) return failure(filesystemError("NOT_FOUND"))
      if (await revisionFor(current.value) !== input.expectedRevision) return failure(filesystemError("CONFLICT"))
      await writeAtomic(current.value, bytes.value, information.mode)
      return success({ relativePath: parsed.value, revision: await revisionFor(current.value) })
    } catch (error) {
      return failure(fromError(error))
    }
  }

  async rename(input: RenameInput): Promise<Result<RenameMutation, FileSystemError>> {
    const grant = this.grant()
    if (!grant.ok) return grant
    const source = await existingWorkspacePath(grant.value, input.fromRelativePath)
    if (!source.ok) return source
    const destination = await this.destination(input.toRelativePath)
    if (!destination.ok) return destination
    try {
      if (await revisionFor(source.value) !== input.expectedRevision) return failure(filesystemError("CONFLICT"))
      try {
        await lstat(destination.value.path)
        return failure(filesystemError("CONFLICT"))
      } catch (error) {
        if (!isNodeError(error, "ENOENT")) return failure(fromError(error))
      }
      await rename(source.value, destination.value.path)
      return success({
        fromRelativePath: input.fromRelativePath,
        relativePath: destination.value.relativePath,
        revision: await revisionFor(destination.value.path),
      })
    } catch (error) {
      return failure(fromError(error))
    }
  }

  async trash(input: TrashInput): Promise<Result<{ readonly relativePath: string; readonly trashed: true }, FileSystemError>> {
    if (!input.confirmed) return failure(filesystemError("CONFIRMATION_REQUIRED"))
    const grant = this.grant()
    if (!grant.ok) return grant
    const current = await existingWorkspacePath(grant.value, input.relativePath)
    if (!current.ok) return current
    try {
      if (await revisionFor(current.value) !== input.expectedRevision) return failure(filesystemError("CONFLICT"))
      await this.trashItem(current.value)
      return success({ relativePath: input.relativePath, trashed: true })
    } catch (error) {
      return failure(error instanceof Error ? filesystemError("TRASH_UNAVAILABLE") : fromError(error))
    }
  }

  async watch(listener: WorkspaceChangeListener): Promise<Result<WorkspaceWatchHandle, FileSystemError>> {
    const grant = this.grant()
    if (!grant.ok) return grant
    if (this.watchHandle !== null) return failure(filesystemError("CONFLICT"))
    const started = await startWorkspaceWatch(grant.value.canonicalRoot, listener)
    if (started.ok) {
      const rawHandle = started.value
      const handle: WorkspaceWatchHandle = {
        stop: () => {
          rawHandle.stop()
          if (this.watchHandle === handle) this.watchHandle = null
        },
      }
      this.watchHandle = handle
      return success(handle)
    }
    return started
  }

  close(): void {
    this.closed = true
    this.stopWatch()
  }

  stopWatch(): void {
    this.watchHandle?.stop()
    this.watchHandle = null
  }

  private grant(): Result<ReturnType<typeof workspaceGrant>, FileSystemError> {
    if (this.closed) return failure(filesystemError("CLOSED"))
    const root = this.rootProvider.currentRoot()
    return root === null
      ? failure(filesystemError("WORKSPACE_REQUIRED"))
      : success(workspaceGrant(root))
  }

  private async destination(relativePath: string): Promise<Result<{ readonly path: string; readonly relativePath: string }, FileSystemError>> {
    const grant = this.grant()
    if (!grant.ok) return grant
    return workspaceDestination(grant.value, relativePath)
  }
}
