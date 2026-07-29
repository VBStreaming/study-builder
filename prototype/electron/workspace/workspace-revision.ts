import { createHash } from "node:crypto"
import { createReadStream } from "node:fs"
import { lstat, readdir } from "node:fs/promises"
import path from "node:path"
import { IpcContractError } from "../ipc/errors.js"
import {
  WORKSPACE_LIMITS,
  isIgnoredWorkspacePath,
} from "./workspace-policy.js"

export type WorkspaceManifestEntry = {
  readonly relativePath: string
  readonly kind: "file" | "directory"
  readonly size: number
  readonly mtimeMs: number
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

export async function entryRevision(entryPath: string): Promise<number> {
  const stats = await lstat(entryPath)
  if (stats.isSymbolicLink()) {
    throw new IpcContractError("PERMISSION_DENIED")
  }
  if (stats.isDirectory()) return directoryRevision(entryPath)
  return fileRevision(entryPath)
}

export function manifestsMatch(
  left: readonly WorkspaceManifestEntry[],
  right: readonly WorkspaceManifestEntry[],
): boolean {
  if (left.length !== right.length) return false
  return left.every((entry, index) => {
    const candidate = right[index]
    return candidate !== undefined
      && entry.relativePath === candidate.relativePath
      && entry.kind === candidate.kind
      && entry.size === candidate.size
      && entry.contentHash === candidate.contentHash
  })
}
