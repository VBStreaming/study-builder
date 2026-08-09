import type { Result } from "./result.js"

export const TERMINAL_ERROR_CODES = [
  "CLOSED",
  "INVALID_INPUT",
  "IO_ERROR",
  "PROCESS_ERROR",
  "WORKSPACE_REQUIRED",
] as const

export type TerminalErrorCode = (typeof TERMINAL_ERROR_CODES)[number]

export type TerminalError = {
  readonly code: TerminalErrorCode
  readonly message: string
  readonly retryable: boolean
}

export type TerminalSnapshot = {
  readonly id: string | null
  readonly state: "idle" | "running" | "exited" | "closed"
  readonly exitCode: number | null
}

export type TerminalSize = {
  readonly cols: number
  readonly rows: number
}

export type TerminalResult<T> = Result<T, TerminalError>

export type TerminalDataListener = (data: string) => void
export type TerminalExitListener = (exitCode: number, signal: number) => void
