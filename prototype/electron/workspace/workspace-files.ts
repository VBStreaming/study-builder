import { randomUUID } from "node:crypto"
import {
  lstat,
  mkdir,
  open,
  readdir,
  rename,
  rm,
} from "node:fs/promises"
import path from "node:path"
import { TextDecoder } from "node:util"
import type { IpcResult } from "../ipc/errors.js"
import { IpcContractError, failure } from "../ipc/errors.js"
import {
  WORKSPACE_LIMITS,
  isIgnoredWorkspacePath,
  isSupportedTextPath,
  resolveWorkspaceDestination,
  resolveWorkspacePath,
  type WorkspaceGrant,
} from "./workspace-policy.js"
import { entryRevision, fileRevision } from "./workspace-revision.js"

export type WorkspaceTreeEntry = {
  readonly relativePath: string
  readonly name: string
  readonly kind: "file" | "directory"
  readonly revision: number
  readonly depth: number
}

function isErrno(error: unknown, code: string): boolean {
  return error instanceof Error
    && "code" in error
    && error.code === code
}

function publicFailure(error: unknown): IpcResult<never> {
  if (error instanceof IpcContractError) return failure(error.code)
  if (isErrno(error, "ENOENT") || isErrno(error, "ENOTDIR")) {
    return failure("NOT_FOUND")
  }
  if (isErrno(error, "EEXIST")) return failure("CONFLICT")
  if (error instanceof Error) return failure("IO_ERROR")
  throw error
}

async function requireCurrentFile(
  grant: WorkspaceGrant,
  relativePath: string,
  expectedRevision: number,
): Promise<IpcResult<string>> {
  const resolved = await resolveWorkspacePath(grant, relativePath)
  if (!resolved.ok) return resolved
  return await fileRevision(resolved.value) === expectedRevision
    ? resolved
    : failure("CONFLICT")
}

export async function listWorkspaceTree(
  grant: WorkspaceGrant,
  relativePath: string,
): Promise<IpcResult<readonly WorkspaceTreeEntry[]>> {
  const root = await resolveWorkspacePath(grant, relativePath, "tree")
  if (!root.ok) return root
  try {
    if (!(await lstat(root.value)).isDirectory()) return failure("NOT_FOUND")
    const entries: WorkspaceTreeEntry[] = []
    async function visit(directory: string, parentRelative: string, depth: number): Promise<void> {
      if (depth >= WORKSPACE_LIMITS.maxTreeDepth) return
      const children = await readdir(directory, { withFileTypes: true })
      children.sort((left, right) => {
        if (left.isDirectory() !== right.isDirectory()) {
          return left.isDirectory() ? -1 : 1
        }
        return left.name.localeCompare(right.name)
      })
      for (const child of children) {
        const childRelative = parentRelative === ""
          ? child.name
          : path.join(parentRelative, child.name)
        if (isIgnoredWorkspacePath(childRelative) || child.isSymbolicLink()) continue
        const absolute = path.join(directory, child.name)
        if (!child.isDirectory() && !child.isFile()) continue
        entries.push({
          relativePath: childRelative.replaceAll(path.sep, "/"),
          name: child.name,
          kind: child.isDirectory() ? "directory" : "file",
          revision: await entryRevision(absolute),
          depth,
        })
        if (entries.length > WORKSPACE_LIMITS.maxTreeEntries) {
          throw new IpcContractError("PERMISSION_DENIED")
        }
        if (child.isDirectory()) await visit(absolute, childRelative, depth + 1)
      }
    }
    await visit(root.value, relativePath, 0)
    return { ok: true, value: entries }
  } catch (error) {
    return publicFailure(error)
  }
}

export async function readWorkspaceFile(
  grant: WorkspaceGrant,
  relativePath: string,
): Promise<IpcResult<{
  readonly relativePath: string
  readonly content: string
  readonly revision: number
}>> {
  if (!isSupportedTextPath(relativePath)) return failure("PERMISSION_DENIED")
  const resolved = await resolveWorkspacePath(grant, relativePath)
  if (!resolved.ok) return resolved
  try {
    const stats = await lstat(resolved.value)
    if (!stats.isFile() || stats.size > WORKSPACE_LIMITS.maxFileBytes) {
      return failure("PERMISSION_DENIED")
    }
    const bytes = await import("node:fs/promises").then(({ readFile }) => readFile(resolved.value))
    if (bytes.includes(0)) return failure("PERMISSION_DENIED")
    let content: string
    try {
      content = new TextDecoder("utf-8", { fatal: true }).decode(bytes)
    } catch (error) {
      if (error instanceof TypeError) return failure("PERMISSION_DENIED")
      throw error
    }
    return {
      ok: true,
      value: {
        relativePath,
        content,
        revision: await fileRevision(resolved.value),
      },
    }
  } catch (error) {
    return publicFailure(error)
  }
}

export async function createWorkspaceFile(
  grant: WorkspaceGrant,
  relativePath: string,
  content: string,
): Promise<IpcResult<{ readonly relativePath: string; readonly revision: number }>> {
  if (
    !isSupportedTextPath(relativePath)
    || Buffer.byteLength(content, "utf8") > WORKSPACE_LIMITS.maxFileBytes
  ) {
    return failure("PERMISSION_DENIED")
  }
  const destination = await resolveWorkspaceDestination(grant, relativePath)
  if (!destination.ok) return destination
  try {
    const revalidated = await resolveWorkspaceDestination(grant, relativePath)
    if (!revalidated.ok) return revalidated
    const handle = await open(revalidated.value, "wx", 0o600)
    try {
      await handle.writeFile(content, "utf8")
      await handle.sync()
    } finally {
      await handle.close()
    }
    return {
      ok: true,
      value: { relativePath, revision: await fileRevision(revalidated.value) },
    }
  } catch (error) {
    return publicFailure(error)
  }
}

export async function createWorkspaceDirectory(
  grant: WorkspaceGrant,
  relativePath: string,
): Promise<IpcResult<{ readonly relativePath: string; readonly revision: number }>> {
  const destination = await resolveWorkspaceDestination(grant, relativePath)
  if (!destination.ok) return destination
  try {
    const revalidated = await resolveWorkspaceDestination(grant, relativePath)
    if (!revalidated.ok) return revalidated
    await mkdir(revalidated.value, { recursive: false, mode: 0o700 })
    return {
      ok: true,
      value: { relativePath, revision: await entryRevision(revalidated.value) },
    }
  } catch (error) {
    return publicFailure(error)
  }
}

export async function writeWorkspaceFile(
  grant: WorkspaceGrant,
  input: {
    readonly relativePath: string
    readonly content: string
    readonly expectedRevision: number
    readonly confirmed: true
  },
): Promise<IpcResult<{ readonly relativePath: string; readonly revision: number }>> {
  if (
    !isSupportedTextPath(input.relativePath)
    || Buffer.byteLength(input.content, "utf8") > WORKSPACE_LIMITS.maxFileBytes
  ) {
    return failure("PERMISSION_DENIED")
  }
  const current = await requireCurrentFile(grant, input.relativePath, input.expectedRevision)
  if (!current.ok) return current
  const tempRelativePath = path.join(
    path.dirname(input.relativePath),
    `.${path.basename(input.relativePath)}.${randomUUID()}.tmp`,
  )
  const temp = await resolveWorkspaceDestination(grant, tempRelativePath)
  if (!temp.ok) return temp
  try {
    const mode = (await lstat(current.value)).mode
    const handle = await open(temp.value, "wx", mode)
    try {
      await handle.writeFile(input.content, "utf8")
      await handle.sync()
    } finally {
      await handle.close()
    }
    const verified = await requireCurrentFile(
      grant,
      input.relativePath,
      input.expectedRevision,
    )
    if (!verified.ok) return verified
    await rename(temp.value, verified.value)
    return {
      ok: true,
      value: {
        relativePath: input.relativePath,
        revision: await fileRevision(verified.value),
      },
    }
  } catch (error) {
    return publicFailure(error)
  } finally {
    await rm(temp.value, { force: true })
  }
}

export async function trashWorkspaceEntry(
  grant: WorkspaceGrant,
  input: {
    readonly relativePath: string
    readonly expectedRevision: number
    readonly confirmed: true
  },
  trashItem: (path: string) => Promise<void>,
): Promise<IpcResult<{ readonly relativePath: string; readonly trashed: true }>> {
  try {
    const resolved = await resolveWorkspacePath(grant, input.relativePath)
    if (!resolved.ok) return resolved
    if (await entryRevision(resolved.value) !== input.expectedRevision) {
      return failure("CONFLICT")
    }
    const verified = await resolveWorkspacePath(grant, input.relativePath)
    if (!verified.ok) return verified
    if (await entryRevision(verified.value) !== input.expectedRevision) {
      return failure("CONFLICT")
    }
    await trashItem(verified.value)
    return {
      ok: true,
      value: { relativePath: input.relativePath, trashed: true },
    }
  } catch (error) {
    return publicFailure(error)
  }
}
