import { realpath } from "node:fs/promises"
import { isAbsolute, join, normalize, relative, sep } from "node:path"
import { failure, success, type Result } from "../../shared/result.js"
import type { FileSystemError } from "../../shared/filesystem-contracts.js"
import type { WorkspaceGrant } from "../../shared/workspace-contracts.js"

type PathResult = Result<string, FileSystemError>

function filesystemError(code: FileSystemError["code"]): FileSystemError {
  const messages: Record<FileSystemError["code"], string> = {
    BINARY_FILE: "바이너리 파일은 편집할 수 없습니다.",
    CONFLICT: "파일이 외부에서 변경되었습니다. 다시 읽어 주세요.",
    CONFIRMATION_REQUIRED: "파일 변경을 확인해야 합니다.",
    CLOSED: "작업공간 파일 서비스가 종료되었습니다.",
    INVALID_PATH: "작업공간 안의 상대 경로만 사용할 수 있습니다.",
    IO_ERROR: "파일 작업을 완료하지 못했습니다. 다시 시도해 주세요.",
    NOT_DIRECTORY: "대상 경로가 폴더가 아닙니다.",
    NOT_FOUND: "파일 또는 폴더를 찾을 수 없습니다.",
    PERMISSION_DENIED: "파일 접근이 허용되지 않았습니다.",
    SENSITIVE_FILE: "민감한 파일은 앱에서 읽거나 수정할 수 없습니다.",
    TOO_LARGE: "파일이 너무 큽니다.",
    TRASH_UNAVAILABLE: "휴지통 기능을 사용할 수 없습니다.",
    WORKSPACE_REQUIRED: "먼저 작업공간을 선택해 주세요.",
  }
  return {
    code,
    message: messages[code],
    retryable: code === "CONFLICT" || code === "IO_ERROR",
  }
}

export { filesystemError }

export function parseRelativePath(input: unknown, allowRoot = false): PathResult {
  if (typeof input !== "string" || input.length === 0 || input.includes("\0")) {
    return allowRoot && input === "" ? success("") : failure(filesystemError("INVALID_PATH"))
  }
  if (isAbsolute(input) || /^[A-Za-z]:[\\/]/u.test(input) || input.includes("\\")) {
    return failure(filesystemError("INVALID_PATH"))
  }
  const normalized = normalize(input).replaceAll(sep, "/")
  if (normalized === ".") return allowRoot ? success("") : failure(filesystemError("INVALID_PATH"))
  if (normalized === ".." || normalized.startsWith("../") || normalized.includes("/../")) {
    return failure(filesystemError("INVALID_PATH"))
  }
  return success(normalized)
}

function inside(root: string, candidate: string): boolean {
  const escaped = relative(root, candidate)
  return escaped === "" || (escaped !== ".." && !escaped.startsWith(`..${sep}`) && !isAbsolute(escaped))
}

export async function existingWorkspacePath(
  grant: WorkspaceGrant,
  relativePath: string,
): Promise<Result<string, FileSystemError>> {
  const parsed = parseRelativePath(relativePath, true)
  if (!parsed.ok) return parsed
  try {
    const candidate = join(grant.canonicalRoot, parsed.value)
    const canonical = await realpath(candidate)
    return inside(grant.canonicalRoot, canonical)
      ? success(canonical)
      : failure(filesystemError("PERMISSION_DENIED"))
  } catch (error) {
    if (error instanceof Error && "code" in error && (error.code === "ENOENT" || error.code === "ENOTDIR")) {
      return failure(filesystemError(error.code === "ENOTDIR" ? "NOT_DIRECTORY" : "NOT_FOUND"))
    }
    if (error instanceof Error && "code" in error && (error.code === "EACCES" || error.code === "EPERM")) {
      return failure(filesystemError("PERMISSION_DENIED"))
    }
    throw error
  }
}

export async function workspaceDestination(
  grant: WorkspaceGrant,
  relativePath: string,
): Promise<Result<{ readonly path: string; readonly relativePath: string }, FileSystemError>> {
  const parsed = parseRelativePath(relativePath)
  if (!parsed.ok) return parsed
  const parentPath = parsed.value.includes("/")
    ? parsed.value.slice(0, parsed.value.lastIndexOf("/"))
    : ""
  const parent = await existingWorkspacePath(grant, parentPath)
  if (!parent.ok) return parent
  return success({
    path: join(parent.value, parsed.value.slice(parentPath.length + (parentPath === "" ? 0 : 1))),
    relativePath: parsed.value,
  })
}

export function workspaceGrant(root: string): WorkspaceGrant {
  return {
    id: root,
    name: root.split(sep).filter(Boolean).at(-1) ?? "Workspace",
    canonicalRoot: root,
  }
}

export function sensitiveFile(relativePath: string): boolean {
  const name = relativePath.split("/").at(-1)?.toLowerCase() ?? ""
  return name === ".env"
    || name.startsWith(".env.")
    || name === "id_rsa"
    || name === "credentials"
    || name === "secrets.json"
    || [".pem", ".key", ".p12", ".pfx"].some((extension) => name.endsWith(extension))
}
