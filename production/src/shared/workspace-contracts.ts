import type { Result } from "./result.js"

export const WORKSPACE_LIFECYCLES = [
  "empty",
  "ready",
  "missing",
  "corrupt",
  "closed",
] as const

export type WorkspaceLifecycle = (typeof WORKSPACE_LIFECYCLES)[number]

export const WORKSPACE_ERROR_CODES = [
  "CANCELLED",
  "CLOSED",
  "CORRUPT_STATE",
  "INVALID_PATH",
  "IO_ERROR",
  "NOT_DIRECTORY",
  "NOT_FOUND",
  "PERMISSION_DENIED",
  "UNSUPPORTED_STATE",
] as const

export type WorkspaceErrorCode = (typeof WORKSPACE_ERROR_CODES)[number]

export type WorkspaceError = {
  readonly code: WorkspaceErrorCode
  readonly message: string
  readonly retryable: boolean
}

export type WorkspaceSnapshot = {
  readonly id: string | null
  readonly name: string | null
  readonly lifecycle: WorkspaceLifecycle
  readonly message: string | null
}

export type WorkspaceGrant = {
  readonly id: string
  readonly name: string
  readonly canonicalRoot: string
}

export type WorkspacePicker = () => Promise<string | null>

export type WorkspaceStore = {
  readonly load: () => Promise<Result<string | null, WorkspaceStorageError>>
  readonly save: (canonicalRoot: string) => Promise<Result<null, WorkspaceStorageError>>
}

export type WorkspaceStorageErrorCode =
  | "CORRUPT_STATE"
  | "IO_ERROR"
  | "UNSUPPORTED_STATE"

export class WorkspaceStorageError extends Error {
  readonly name = "WorkspaceStorageError"

  constructor(
    readonly code: WorkspaceStorageErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options)
  }
}

const WORKSPACE_MESSAGES = {
  CANCELLED: "작업공간 선택을 취소했습니다.",
  CLOSED: "작업공간 세션이 종료되었습니다.",
  CORRUPT_STATE: "최근 작업공간 기록을 읽지 못했습니다. 다시 선택해 주세요.",
  INVALID_PATH: "작업공간 경로가 올바르지 않습니다.",
  IO_ERROR: "작업공간 상태를 저장하지 못했습니다. 다시 시도해 주세요.",
  NOT_DIRECTORY: "선택한 경로가 폴더가 아닙니다.",
  NOT_FOUND: "작업공간 폴더를 찾을 수 없습니다.",
  PERMISSION_DENIED: "작업공간 접근이 허용되지 않았습니다.",
  UNSUPPORTED_STATE: "지원하지 않는 작업공간 저장 형식입니다.",
} as const satisfies Record<WorkspaceErrorCode, string>

const RETRYABLE_CODES = new Set<WorkspaceErrorCode>(["IO_ERROR"])

export function workspaceError(code: WorkspaceErrorCode): WorkspaceError {
  return {
    code,
    message: WORKSPACE_MESSAGES[code],
    retryable: RETRYABLE_CODES.has(code),
  }
}
