import { createHash } from "node:crypto"
import { lstat, realpath, stat } from "node:fs/promises"
import { basename, isAbsolute } from "node:path"
import { failure, success, type Result } from "../../shared/result.js"
import {
  workspaceError,
  type WorkspaceError,
  type WorkspaceGrant,
} from "../../shared/workspace-contracts.js"

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error && typeof error.code === "string"
}

function pathFailure(error: unknown): Result<never, WorkspaceError> {
  if (!isNodeError(error)) throw error
  switch (error.code) {
    case "ENOENT":
      return failure(workspaceError("NOT_FOUND"))
    case "ENOTDIR":
      return failure(workspaceError("NOT_DIRECTORY"))
    case "EACCES":
    case "EPERM":
      return failure(workspaceError("PERMISSION_DENIED"))
    default:
      return failure(workspaceError("IO_ERROR"))
  }
}

export async function canonicalizeWorkspacePath(
  input: unknown,
): Promise<Result<WorkspaceGrant, WorkspaceError>> {
  if (typeof input !== "string" || !isAbsolute(input) || input.includes("\0")) {
    return failure(workspaceError("INVALID_PATH"))
  }

  try {
    const selected = await lstat(input)
    if (selected.isSymbolicLink()) return failure(workspaceError("PERMISSION_DENIED"))
    if (!selected.isDirectory()) return failure(workspaceError("NOT_DIRECTORY"))
    const canonicalRoot = await realpath(input)
    const canonicalStats = await stat(canonicalRoot)
    if (!canonicalStats.isDirectory()) return failure(workspaceError("NOT_DIRECTORY"))
    const name = basename(canonicalRoot) || "Workspace"
    const id = createHash("sha256").update(canonicalRoot).digest("hex").slice(0, 32)
    return success({ id, name, canonicalRoot })
  } catch (error) {
    return pathFailure(error)
  }
}
