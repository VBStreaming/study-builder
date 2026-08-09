import type { Result } from "./result.js"

export const FILESYSTEM_ERROR_CODES = [
  "BINARY_FILE",
  "CONFLICT",
  "CONFIRMATION_REQUIRED",
  "CLOSED",
  "INVALID_PATH",
  "IO_ERROR",
  "NOT_DIRECTORY",
  "NOT_FOUND",
  "PERMISSION_DENIED",
  "SENSITIVE_FILE",
  "TOO_LARGE",
  "TRASH_UNAVAILABLE",
  "WORKSPACE_REQUIRED",
] as const

export type FileSystemErrorCode = (typeof FILESYSTEM_ERROR_CODES)[number]

export type FileSystemError = {
  readonly code: FileSystemErrorCode
  readonly message: string
  readonly retryable: boolean
}

export type FileSystemEntry = {
  readonly relativePath: string
  readonly name: string
  readonly kind: "file" | "directory"
  readonly revision: string | null
  readonly size: number
}

export type FileContent = {
  readonly relativePath: string
  readonly content: string
  readonly revision: string
}

export type FileMutation = {
  readonly relativePath: string
  readonly revision: string
}

export type RenameMutation = {
  readonly fromRelativePath: string
  readonly relativePath: string
  readonly revision: string
}

export type FileSystemResult<T> = Result<T, FileSystemError>

export type WorkspaceRootProvider = {
  readonly currentRoot: () => string | null
}

export type TrashItem = (absolutePath: string) => Promise<void>

export type WorkspaceChange =
  | {
      readonly kind: "created" | "changed" | "removed"
      readonly relativePath: string
    }
  | {
      readonly kind: "error"
      readonly message: string
      readonly recoverable: true
    }

export type WorkspaceChangeListener = (change: WorkspaceChange) => void

export type WorkspaceWatchHandle = {
  readonly stop: () => void
}
