import { randomUUID } from "node:crypto"
import * as pty from "node-pty"
import { failure, success } from "../../shared/result.js"
import type { WorkspaceRootProvider } from "../../shared/filesystem-contracts.js"
import {
  type TerminalDataListener,
  type TerminalExitListener,
  type TerminalError,
  type TerminalResult,
  type TerminalSnapshot,
  type TerminalSize,
} from "../../shared/terminal-contracts.js"

const sensitiveEnvironmentVariable = /(?:^|_)(?:API_?KEY|ACCESS_?KEY|KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIALS?)(?:_|$)/i

function terminalEnvironment(): NodeJS.ProcessEnv {
  return Object.fromEntries(
    Object.entries(process.env).filter(([name, value]) => value !== undefined && !sensitiveEnvironmentVariable.test(name)),
  )
}

export function terminalError(code: TerminalError["code"]): TerminalError {
  const messages: Record<TerminalError["code"], string> = {
    CLOSED: "터미널이 종료되었습니다.",
    INVALID_INPUT: "터미널 입력 또는 크기가 올바르지 않습니다.",
    IO_ERROR: "터미널을 시작하지 못했습니다.",
    PROCESS_ERROR: "터미널 프로세스가 종료되었습니다.",
    WORKSPACE_REQUIRED: "먼저 작업공간을 선택해 주세요.",
  }
  return { code, message: messages[code], retryable: code === "IO_ERROR" }
}

function validSize(size: TerminalSize): boolean {
  return Number.isInteger(size.cols)
    && Number.isInteger(size.rows)
    && size.cols >= 2
    && size.cols <= 400
    && size.rows >= 2
    && size.rows <= 200
}

export class TerminalService {
  private session: TerminalSession | null = null

  constructor(private readonly rootProvider: WorkspaceRootProvider) {}

  open(
    size: TerminalSize,
    onData: TerminalDataListener,
    onExit: TerminalExitListener,
  ): TerminalResult<TerminalSnapshot> {
    if (!validSize(size)) return failure(terminalError("INVALID_INPUT"))
    if (this.session !== null) return failure(terminalError("IO_ERROR"))
    const root = this.rootProvider.currentRoot()
    if (root === null) return failure(terminalError("WORKSPACE_REQUIRED"))
    try {
      this.session = new TerminalSession(root, size, onData, onExit, () => {
        this.session = null
      })
      return success(this.session.snapshot())
    } catch (error) {
      return failure(error instanceof Error ? terminalError("IO_ERROR") : terminalError("PROCESS_ERROR"))
    }
  }

  write(data: string): TerminalResult<null> {
    if (typeof data !== "string" || data.length > 64 * 1024) return failure(terminalError("INVALID_INPUT"))
    if (this.session === null) return failure(terminalError("CLOSED"))
    return this.session.write(data)
  }

  resize(size: TerminalSize): TerminalResult<null> {
    if (!validSize(size)) return failure(terminalError("INVALID_INPUT"))
    if (this.session === null) return failure(terminalError("CLOSED"))
    return this.session.resize(size)
  }

  close(): TerminalResult<null> {
    if (this.session === null) return success(null)
    this.session.close()
    this.session = null
    return success(null)
  }
}

class TerminalSession {
  private readonly id = randomUUID()
  private state: TerminalSnapshot["state"] = "running"
  private exitCode: number | null = null
  private readonly process: pty.IPty

  constructor(
    root: string,
    size: TerminalSize,
    onData: TerminalDataListener,
    onExit: TerminalExitListener,
    onClosed: () => void,
  ) {
    const shell = process.platform === "win32" ? process.env["ComSpec"] ?? "cmd.exe" : process.env["SHELL"] ?? "/bin/sh"
    const args = process.platform === "win32" ? [] : ["-l"]
    this.process = pty.spawn(shell, args, {
      name: "xterm-color",
      cols: size.cols,
      rows: size.rows,
      cwd: root,
      env: terminalEnvironment(),
    })
    this.process.onData(onData)
    this.process.onExit(({ exitCode, signal }) => {
      this.exitCode = exitCode
      this.state = "exited"
      onExit(exitCode, signal ?? 0)
      onClosed()
    })
  }

  snapshot(): TerminalSnapshot {
    return { id: this.id, state: this.state, exitCode: this.exitCode }
  }

  write(data: string): TerminalResult<null> {
    if (this.state !== "running") return failure(terminalError("CLOSED"))
    try {
      this.process.write(data)
      return success(null)
    } catch {
      return failure(terminalError("PROCESS_ERROR"))
    }
  }

  resize(size: TerminalSize): TerminalResult<null> {
    if (this.state !== "running") return failure(terminalError("CLOSED"))
    try {
      this.process.resize(size.cols, size.rows)
      return success(null)
    } catch {
      return failure(terminalError("PROCESS_ERROR"))
    }
  }

  close(): void {
    if (this.state !== "running") return
    this.state = "closed"
    this.process.kill()
  }
}
