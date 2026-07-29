export type TerminalProcess = {
  readonly pid: number
  readonly kill: (signal?: string) => void
}

export type TerminalProcessControl = {
  readonly kill: (pid: number, signal: "SIGKILL") => void
  readonly isAlive: (pid: number) => boolean
  readonly wait: (milliseconds: number) => Promise<void>
}

type TerminationOptions = {
  readonly process: TerminalProcess
  readonly control: TerminalProcessControl
  readonly isClosed: () => boolean
}

const RETRY_COUNT = 4
const RETRY_DELAY_MS = 50

function isMissingProcess(error: unknown): boolean {
  return error instanceof Error
    && "code" in error
    && error.code === "ESRCH"
}

function nativeIsAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    if (isMissingProcess(error)) return false
    if (error instanceof Error) return true
    throw error
  }
}

export const nativeTerminalProcessControl: TerminalProcessControl = {
  kill: (pid, signal) => process.kill(pid, signal),
  isAlive: nativeIsAlive,
  wait: (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
}

function signalPty(process: TerminalProcess): void {
  try {
    process.kill("SIGKILL")
  } catch (error) {
    if (!(error instanceof Error)) throw error
  }
}

function signalOs(
  process: TerminalProcess,
  control: TerminalProcessControl,
): boolean {
  try {
    control.kill(process.pid, "SIGKILL")
    return false
  } catch (error) {
    if (isMissingProcess(error)) return true
    if (error instanceof Error) return false
    throw error
  }
}

export async function terminateTrackedProcess(
  options: TerminationOptions,
): Promise<boolean> {
  for (let attempt = 0; attempt < RETRY_COUNT; attempt += 1) {
    if (options.isClosed()) return true
    signalPty(options.process)
    if (options.isClosed() || !options.control.isAlive(options.process.pid)) return true
    if (signalOs(options.process, options.control)) return true
    if (options.isClosed() || !options.control.isAlive(options.process.pid)) return true
    if (attempt < RETRY_COUNT - 1) await options.control.wait(RETRY_DELAY_MS)
  }
  return options.isClosed() || !options.control.isAlive(options.process.pid)
}
