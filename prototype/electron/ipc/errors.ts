export type PublicErrorCode =
  | "INVALID_INPUT"
  | "PERMISSION_DENIED"
  | "NOT_FOUND"
  | "CONFLICT"
  | "CANCELLED"
  | "IO_ERROR"
  | "PROCESS_ERROR"
  | "PROVIDER_ERROR"
  | "UNAVAILABLE"

export type PublicError = {
  readonly code: PublicErrorCode
  readonly message: string
  readonly retryable: boolean
}

export type IpcResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: PublicError }

const ERROR_DETAILS = {
  INVALID_INPUT: { message: "입력값이 올바르지 않습니다.", retryable: false },
  PERMISSION_DENIED: { message: "허용되지 않은 작업입니다.", retryable: false },
  NOT_FOUND: { message: "요청한 항목을 찾을 수 없습니다.", retryable: false },
  CONFLICT: { message: "다른 변경과 충돌했습니다.", retryable: true },
  CANCELLED: { message: "작업이 취소되었습니다.", retryable: true },
  IO_ERROR: { message: "파일 작업에 실패했습니다.", retryable: true },
  PROCESS_ERROR: { message: "프로세스 작업에 실패했습니다.", retryable: true },
  PROVIDER_ERROR: { message: "제공자 요청에 실패했습니다.", retryable: false },
  UNAVAILABLE: { message: "이 기능을 사용할 수 없습니다.", retryable: false },
} as const satisfies Record<
  PublicErrorCode,
  { readonly message: string; readonly retryable: boolean }
>

export class IpcContractError extends Error {
  readonly name = "IpcContractError"

  constructor(
    readonly code: PublicErrorCode,
    readonly diagnostic?: string,
    options?: ErrorOptions,
  ) {
    super(ERROR_DETAILS[code].message, options)
  }
}

export function publicError(
  code: PublicErrorCode,
  retryable = ERROR_DETAILS[code].retryable,
): PublicError {
  return { code, message: ERROR_DETAILS[code].message, retryable }
}

export function failure(
  code: PublicErrorCode,
  retryable = ERROR_DETAILS[code].retryable,
): IpcResult<never> {
  return { ok: false, error: publicError(code, retryable) }
}

export function toPublicFailure(error: unknown): IpcResult<never> {
  if (error instanceof IpcContractError) {
    return failure(error.code)
  }
  return failure("UNAVAILABLE")
}

export function providerFailure(
  failureKind: "timeout" | "rate-limit" | "server" | "network" | "auth" | "protocol",
): IpcResult<never> {
  return failure(
    "PROVIDER_ERROR",
    failureKind !== "protocol" && failureKind !== "auth",
  )
}
