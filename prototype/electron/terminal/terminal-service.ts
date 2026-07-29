import { randomUUID } from "node:crypto"
import { spawn } from "node-pty"
import { failure, type IpcResult } from "../ipc/errors.js"
import {
  APPROVED_COMMAND,
  approvedExecutable,
  isApprovedCommand,
  type ApprovalStore,
} from "./approval-store.js"
import {
  reducedTerminalEnvironment,
  terminalChunks,
  utf8Tail,
} from "./terminal-output.js"

const MAX_TAIL_BYTES = 1_024 * 1_024, MAX_SUMMARY_BYTES = 64 * 1_024

type TerminalDataEvent = {
  readonly sessionId: string
  readonly chunk: string
}

type TerminalExitEvent = {
  readonly sessionId: string
  readonly exitCode: number | null
  readonly signal: number | null
  readonly summary: string
}

export type TerminalPty = {
  readonly onData: (listener: (data: string) => void) => { readonly dispose: () => void }
  readonly onExit: (
    listener: (event: { readonly exitCode: number; readonly signal?: number }) => void,
  ) => { readonly dispose: () => void }
  readonly resize: (cols: number, rows: number) => void
  readonly kill: (signal?: string) => void
}

export type PtyFactory = (
  file: string,
  args: string[],
  options: {
    readonly name: string
    readonly cols: number
    readonly rows: number
    readonly cwd: string
    readonly env: Record<string, string>
  },
) => TerminalPty

type Session = {
  readonly ownerId: number
  readonly sessionId: string
  readonly pty: TerminalPty
  readonly subscriptions: Array<{ readonly dispose: () => void }>
  timers: NodeJS.Timeout[]
  tail: string
  truncated: boolean
  closed: boolean
  sentSignal: number | null
}

type TerminalServiceOptions = {
  readonly approvals: ApprovalStore
  readonly workspaceRoot: () => string | null
  readonly emitData: (ownerId: number, event: TerminalDataEvent) => void
  readonly emitExit: (ownerId: number, event: TerminalExitEvent) => void
  readonly ptyFactory?: PtyFactory
  readonly environment?: NodeJS.ProcessEnv
  readonly setTimer?: typeof setTimeout
}

function success<T>(value: T): IpcResult<T> {
  return { ok: true, value }
}

export class TerminalService {
  readonly sessions = new Map<number, Session>()
  readonly endedSessionIds = new Map<number, string>()
  readonly ptyFactory: PtyFactory
  readonly environment: NodeJS.ProcessEnv
  readonly setTimer: typeof setTimeout

  constructor(private readonly options: TerminalServiceOptions) {
    this.ptyFactory = options.ptyFactory ?? spawn
    this.environment = options.environment ?? process.env
    this.setTimer = options.setTimer ?? setTimeout
  }

  async approve(
    ownerId: number,
    input: {
      readonly commandId: string
      readonly display: string
      readonly executable: string
      readonly args: readonly string[]
    },
  ): Promise<IpcResult<{ readonly approvalToken: string; readonly expiresAt: number }>> {
    const root = this.options.workspaceRoot()
    if (root === null) return failure("PERMISSION_DENIED")
    if (this.sessions.has(ownerId)) return failure("CONFLICT")
    if (!isApprovedCommand(input)) return failure("PERMISSION_DENIED")
    if (await approvedExecutable(root) === null) return failure("PERMISSION_DENIED")
    return success(this.options.approvals.create(ownerId, root, APPROVED_COMMAND))
  }

  async start(
    ownerId: number,
    input: {
      readonly approvalToken: string
      readonly cols: number
      readonly rows: number
    },
  ): Promise<IpcResult<{ readonly sessionId: string }>> {
    const root = this.options.workspaceRoot()
    if (root === null) return failure("PERMISSION_DENIED")
    if (this.sessions.has(ownerId)) return failure("CONFLICT")
    const command = this.options.approvals.consume(
      input.approvalToken,
      ownerId,
      root,
    )
    if (command === null) return failure("PERMISSION_DENIED")
    const executable = await approvedExecutable(root)
    if (executable === null) return failure("PERMISSION_DENIED")
    this.endedSessionIds.delete(ownerId)
    const sessionId = randomUUID()
    try {
      const child = this.ptyFactory(
        executable,
        [...command.args],
        {
          name: "xterm-256color",
          cols: input.cols,
          rows: input.rows,
          cwd: root,
          env: reducedTerminalEnvironment(this.environment),
        },
      )
      const session: Session = {
        ownerId,
        sessionId,
        pty: child,
        subscriptions: [],
        timers: [],
        tail: "",
        truncated: false,
        closed: false,
        sentSignal: null,
      }
      session.subscriptions.push(
        child.onData((value) => this.onData(session, value)),
        child.onExit((event) => this.onExit(session, event.exitCode, event.signal ?? null)),
      )
      this.sessions.set(ownerId, session)
      return success({ sessionId })
    } catch (error) {
      if (error instanceof Error) return failure("PROCESS_ERROR")
      throw error
    }
  }

  async resize(
    ownerId: number,
    input: { readonly sessionId: string; readonly cols: number; readonly rows: number },
  ): Promise<IpcResult<{ readonly sessionId: string }>> {
    const session = this.ownedSession(ownerId, input.sessionId)
    if (session === null) return failure("NOT_FOUND")
    try {
      session.pty.resize(input.cols, input.rows)
      return success({ sessionId: input.sessionId })
    } catch (error) {
      if (error instanceof Error) return failure("PROCESS_ERROR")
      throw error
    }
  }

  async cancel(
    ownerId: number,
    input: { readonly sessionId: string },
  ): Promise<IpcResult<{ readonly sessionId: string; readonly stopped: boolean }>> {
    const session = this.ownedSession(ownerId, input.sessionId)
    if (session === null) {
      return this.endedSessionIds.get(ownerId) === input.sessionId
        ? success({ sessionId: input.sessionId, stopped: false })
        : failure("PERMISSION_DENIED")
    }
    const term = this.setTimer(() => {
      if (!session.closed) this.tryKill(session, "SIGTERM", 15)
    }, 2_000)
    const kill = this.setTimer(() => {
      if (!session.closed) {
        this.tryKill(session, "SIGKILL", 9)
        this.onExit(session, null, 9)
      }
    }, 4_000)
    session.timers.push(term, kill)
    return this.tryKill(session, "SIGINT", 2)
      ? success({ sessionId: input.sessionId, stopped: true })
      : failure("PROCESS_ERROR")
  }

  disposeOwner(ownerId: number): void {
    this.options.approvals.clearOwner(ownerId)
    const session = this.sessions.get(ownerId)
    if (session === undefined) return
    this.tryKill(session, "SIGKILL", 9)
    this.finish(session)
  }

  dispose(): void {
    for (const ownerId of [...this.sessions.keys()]) this.disposeOwner(ownerId)
    this.endedSessionIds.clear()
    this.options.approvals.clear()
  }

  private ownedSession(ownerId: number, sessionId: string): Session | null {
    const session = this.sessions.get(ownerId)
    return session?.sessionId === sessionId ? session : null
  }

  private onData(session: Session, value: string): void {
    if (session.closed) return
    const combined = session.tail + value
    if (Buffer.byteLength(combined) > MAX_TAIL_BYTES) session.truncated = true
    session.tail = utf8Tail(combined, MAX_TAIL_BYTES)
    for (const chunk of terminalChunks(value)) {
      this.options.emitData(session.ownerId, { sessionId: session.sessionId, chunk })
    }
  }

  private tryKill(session: Session, signal: string, sentSignal: number): boolean {
    session.sentSignal = sentSignal
    try {
      session.pty.kill(signal)
      return true
    } catch {
      return false
    }
  }

  private onExit(session: Session, exitCode: number | null, signal: number | null): void {
    if (session.closed) return
    const summary = utf8Tail(session.tail, MAX_SUMMARY_BYTES)
    this.finish(session)
    this.options.emitExit(session.ownerId, {
      sessionId: session.sessionId,
      exitCode,
      signal: signal !== null && signal > 0 ? signal : session.sentSignal,
      summary,
    })
  }

  private finish(session: Session): void {
    if (session.closed) return
    session.closed = true
    for (const timer of session.timers) clearTimeout(timer)
    session.timers = []
    for (const subscription of session.subscriptions) subscription.dispose()
    this.sessions.delete(session.ownerId)
    this.endedSessionIds.set(session.ownerId, session.sessionId)
  }
}
