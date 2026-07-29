import { createHash } from "node:crypto"
import { createReadStream } from "node:fs"
import { lstat, readdir } from "node:fs/promises"
import path from "node:path"
import { IpcContractError } from "../ipc/errors.js"
import {
  WORKSPACE_LIMITS,
  isIgnoredWorkspacePath,
  resolveWorkspacePath,
  type WorkspaceGrant,
} from "./workspace-policy.js"

export type WorkspaceManifestEntry = {
  readonly relativePath: string
  readonly kind: "file" | "directory"
  readonly size: number
  readonly mtimeMs: number
  readonly contentHash?: string
}

export type WorkspaceCopyManifestEntry = {
  readonly relativePath: string
  readonly kind: "file" | "directory"
  readonly size?: number
  readonly contentHash?: string
}

async function hashFile(filePath: string): Promise<string> {
  const hash = createHash("sha256")
  for await (const chunk of createReadStream(filePath)) {
    hash.update(chunk)
  }
  return hash.digest("hex")
}

function revisionFrom(parts: readonly unknown[]): number {
  const digest = createHash("sha256")
    .update(JSON.stringify(parts))
    .digest("hex")
  return Number.parseInt(digest.slice(0, 13), 16)
}

export async function fileRevision(filePath: string): Promise<number> {
  const stats = await lstat(filePath)
  if (!stats.isFile() || stats.isSymbolicLink()) {
    throw new IpcContractError("PERMISSION_DENIED")
  }
  return revisionFrom([
    filePath,
    "file",
    stats.size,
    stats.mtimeMs,
    await hashFile(filePath),
  ])
}

export async function directoryManifest(
  directoryPath: string,
): Promise<readonly WorkspaceManifestEntry[]> {
  const entries: WorkspaceManifestEntry[] = []

  async function visit(currentPath: string, relativePath: string, depth: number): Promise<void> {
    if (depth > WORKSPACE_LIMITS.maxTreeDepth) {
      throw new IpcContractError("PERMISSION_DENIED")
    }
    const stats = await lstat(currentPath)
    if (stats.isSymbolicLink()) {
      throw new IpcContractError("PERMISSION_DENIED")
    }
    const manifestPath = relativePath === "" ? "." : relativePath
    if (stats.isDirectory()) {
      entries.push({
        relativePath: manifestPath,
        kind: "directory",
        size: stats.size,
        mtimeMs: stats.mtimeMs,
      })
      const children = await readdir(currentPath, { withFileTypes: true })
      children.sort((left, right) => left.name.localeCompare(right.name))
      for (const child of children) {
        const childRelativePath = relativePath === ""
          ? child.name
          : path.join(relativePath, child.name)
        if (isIgnoredWorkspacePath(childRelativePath) || child.isSymbolicLink()) {
          continue
        }
        await visit(path.join(currentPath, child.name), childRelativePath, depth + 1)
        if (entries.length > WORKSPACE_LIMITS.maxTreeEntries) {
          throw new IpcContractError("PERMISSION_DENIED")
        }
      }
      return
    }
    if (!stats.isFile()) {
      throw new IpcContractError("PERMISSION_DENIED")
    }
    entries.push({
      relativePath: manifestPath,
      kind: "file",
      size: stats.size,
      mtimeMs: stats.mtimeMs,
      contentHash: await hashFile(currentPath),
    })
  }

  await visit(directoryPath, "", 0)
  return entries
}

export async function directoryRevision(directoryPath: string): Promise<number> {
  return revisionFrom([directoryPath, await directoryManifest(directoryPath)])
}

export async function strictWorkspaceDirectoryManifest(
  grant: WorkspaceGrant,
  workspaceRelativePath: string,
): Promise<readonly WorkspaceCopyManifestEntry[]> {
  const root = await resolveWorkspacePath(grant, workspaceRelativePath)
  if (!root.ok) throw new IpcContractError(root.error.code)
  const entries: WorkspaceCopyManifestEntry[] = []

  async function visit(
    currentWorkspacePath: string,
    manifestPath: string,
    depth: number,
  ): Promise<void> {
    if (depth > WORKSPACE_LIMITS.maxTreeDepth) {
      throw new IpcContractError("PERMISSION_DENIED")
    }
    if (isIgnoredWorkspacePath(currentWorkspacePath)) {
      throw new IpcContractError("PERMISSION_DENIED")
    }
    const resolved = await resolveWorkspacePath(grant, currentWorkspacePath)
    if (!resolved.ok) throw new IpcContractError(resolved.error.code)
    const stats = await lstat(resolved.value)
    if (stats.isSymbolicLink()) {
      throw new IpcContractError("PERMISSION_DENIED")
    }
    if (stats.isDirectory()) {
      entries.push({ relativePath: manifestPath, kind: "directory" })
      const children = await readdir(resolved.value, { withFileTypes: true })
      children.sort((left, right) => left.name.localeCompare(right.name))
      for (const child of children) {
        if (child.isSymbolicLink()) {
          throw new IpcContractError("PERMISSION_DENIED")
        }
        const childWorkspacePath = path.join(currentWorkspacePath, child.name)
        if (isIgnoredWorkspacePath(childWorkspacePath)) {
          throw new IpcContractError("PERMISSION_DENIED")
        }
        const childManifestPath = manifestPath === "."
          ? child.name
          : path.join(manifestPath, child.name)
        await visit(childWorkspacePath, childManifestPath, depth + 1)
      }
    } else if (stats.isFile()) {
      entries.push({
        relativePath: manifestPath,
        kind: "file",
        size: stats.size,
        contentHash: await hashFile(resolved.value),
      })
    } else {
      throw new IpcContractError("PERMISSION_DENIED")
    }
    if (entries.length > WORKSPACE_LIMITS.maxTreeEntries) {
      throw new IpcContractError("PERMISSION_DENIED")
    }
  }

  await visit(workspaceRelativePath, ".", 0)
  return entries
}

export async function entryRevision(entryPath: string): Promise<number> {
  const stats = await lstat(entryPath)
  if (stats.isSymbolicLink()) {
    throw new IpcContractError("PERMISSION_DENIED")
  }
  if (stats.isDirectory()) return directoryRevision(entryPath)
  return fileRevision(entryPath)
}

export function copyManifestsMatch(
  left: readonly WorkspaceCopyManifestEntry[],
  right: readonly WorkspaceCopyManifestEntry[],
): boolean {
  return JSON.stringify(left) === JSON.stringify(right)
}
