import { randomUUID } from "node:crypto"
import { access, constants } from "node:fs/promises"
import { isAbsolute } from "node:path"
import { spawn } from "node-pty"
import { failure, type IpcResult } from "../ipc/errors.js"
import {
  approvedCommand,
  approvedExecutable,
  INTERACTIVE_SHELL_COMMAND,
} from "./approval-store.js"
import {
  reducedTerminalEnvironment,
  terminalChunks,
  utf8Tail,
} from "./terminal-output.js"
import {
  nativeTerminalProcessControl,
  terminateTrackedProcess,
  type TerminalProcessControl,
} from "./terminal-process.js"
import type {
  PtyFactory,
  TerminalServiceOptions,
  TerminalSession,
} from "./terminal-types.js"

export type { PtyFactory, TerminalPty } from "./terminal-types.js"

const MAX_TAIL_BYTES = 1_024 * 1_024
const MAX_SUMMARY_BYTES = 64 * 1_024
const MAX_INPUT_BYTES = 64 * 1_024

function success<T>(value: T): IpcResult<T> {
  return { ok: true, value }
}

async function executable(candidate: string | undefined): Promise<string | null> {
  if (candidate === undefined || candidate.trim() === "") return null
  if (!isAbsolute(candidate)) return null
  try {
    await access(candidate, constants.X_OK)
    return candidate
  } catch {
    return null
  }
}

async function resolveShell(
  environment: NodeJS.ProcessEnv,
  platform: NodeJS.Platform,
): Promise<{ readonly executable: string; readonly args: string[] } | null> {
  if (platform === "win32") {
    const command = environment["COMSPEC"]?.trim()
    return command ? { executable: command, args: [] } : null
  }

  const candidates = [
    environment["SHELL"],
    platform === "darwin" ? "/bin/zsh" : undefined,
    "/bin/bash",
    "/bin/sh",
  ]
  for (const candidate of candidates) {
    const resolved = await executable(candidate)
    if (resolved !== null) return { executable: resolved, args: ["-l"] }
  }
  return null
}

export class TerminalService {
  readonly sessions = new Map<number, TerminalSession>()
  readonly endedSessionIds = new Map<number, string>()
  readonly summaries = new Map<number, string>()
  readonly ptyFactory: PtyFactory
  readonly environment: NodeJS.ProcessEnv
  readonly platform: NodeJS.Platform
  readonly setTimer: typeof setTimeout
  readonly processControl: TerminalProcessControl

  constructor(private readonly options: TerminalServiceOptions) {
    this.ptyFactory = options.ptyFactory ?? spawn
    this.environment = options.environment ?? process.env
    this.platform = options.platform ?? process.platform
    this.setTimer = options.setTimer ?? setTimeout
    this.processControl = options.processControl ?? nativeTerminalProcessControl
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
    const command = approvedCommand(input)
    if (command === null) return failure("PERMISSION_DENIED")
    if (
      command.commandId !== INTERACTIVE_SHELL_COMMAND.commandId
      && await approvedExecutable(root) === null
    ) {
      return failure("PERMISSION_DENIED")
    }
    if (
      command.commandId === INTERACTIVE_SHELL_COMMAND.commandId
      && await resolveShell(this.environment, this.platform) === null
    ) {
      return failure("UNAVAILABLE")
    }
    return success(this.options.approvals.create(ownerId, root, command))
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

    const shell = command.commandId === INTERACTIVE_SHELL_COMMAND.commandId
      ? await resolveShell(this.environment, this.platform)
      : null
    const commandExecutable = shell?.executable ?? await approvedExecutable(root)
    if (commandExecutable === null) return failure("PERMISSION_DENIED")
    const args = shell?.args ?? [...command.args]
    const kind = shell === null ? "command" as const : "shell" as const

    this.endedSessionIds.delete(ownerId)
    const sessionId = randomUUID()
    try {
      const child = this.ptyFactory(
        commandExecutable,
        args,
        {
          name: "xterm-256color",
          cols: input.cols,
          rows: input.rows,
          cwd: root,
          env: reducedTerminalEnvironment(this.environment),
        },
      )
      const session: TerminalSession = {
        ownerId,
        sessionId,
        kind,
        pty: child,
        subscriptions: [],
        timers: [],
        tail: "",
        truncated: false,
        closed: false,
        sentSignal: null,
        cleanup: null,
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

  input(
    ownerId: number,
    input: { readonly sessionId: string; readonly data: string },
  ): IpcResult<{ readonly sessionId: string; readonly accepted: true }> {
    const session = this.ownedSession(ownerId, input.sessionId)
    if (session === null || session.kind !== "shell") {
      return failure("PERMISSION_DENIED")
    }
    if (Buffer.byteLength(input.data, "utf8") > MAX_INPUT_BYTES) {
      return failure("INVALID_INPUT")
    }
    if (typeof session.pty.write !== "function") return failure("PROCESS_ERROR")
    try {
      session.pty.write(input.data)
      return success({ sessionId: input.sessionId, accepted: true })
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
        session.sentSignal = 9
        void this.terminate(session).then((cleaned) => {
          if (!cleaned) {
            this.options.reportCleanupFailure?.(session.ownerId, session.sessionId)
          }
        })
      }
    }, 4_000)
    session.timers.push(term, kill)
    return this.tryKill(session, "SIGINT", 2)
      ? success({ sessionId: input.sessionId, stopped: true })
      : failure("PROCESS_ERROR")
  }

  async disposeOwner(ownerId: number): Promise<boolean> {
    this.options.approvals.clearOwner(ownerId)
    this.summaries.delete(ownerId)
    const session = this.sessions.get(ownerId)
    if (session === undefined) return true
    session.sentSignal = 9
    return this.terminate(session)
  }

  async dispose(): Promise<boolean> {
    this.options.approvals.clear()
    const cleaned = (await Promise.all(
      [...this.sessions.keys()].map((ownerId) => this.disposeOwner(ownerId)),
    )).every((result) => result)
    if (cleaned) {
      this.endedSessionIds.clear()
      this.summaries.clear()
    }
    return cleaned
  }

  latestSummary(ownerId: number): string {
    return this.summaries.get(ownerId) ?? ""
  }

  contextSummary(ownerId: number): string {
    const active = this.sessions.get(ownerId)
    return active === undefined
      ? this.latestSummary(ownerId)
      : utf8Tail(active.tail, MAX_SUMMARY_BYTES)
  }

  private ownedSession(ownerId: number, sessionId: string): TerminalSession | null {
    const session = this.sessions.get(ownerId)
    return session?.sessionId === sessionId ? session : null
  }

  private onData(session: TerminalSession, value: string): void {
    if (session.closed) return
    const combined = session.tail + value
    if (Buffer.byteLength(combined) > MAX_TAIL_BYTES) session.truncated = true
    session.tail = utf8Tail(combined, MAX_TAIL_BYTES)
    for (const chunk of terminalChunks(value)) {
      this.options.emitData(session.ownerId, { sessionId: session.sessionId, chunk })
    }
  }

  private tryKill(session: TerminalSession, signal: string, sentSignal: number): boolean {
    session.sentSignal = sentSignal
    try {
      session.pty.kill(signal)
      return true
    } catch {
      return false
    }
  }

  private terminate(session: TerminalSession): Promise<boolean> {
    if (session.cleanup !== null) return session.cleanup
    const cleanup = this.terminateSession(session)
    session.cleanup = cleanup
    void cleanup.then((cleaned) => {
      if (!cleaned) session.cleanup = null
    })
    return cleanup
  }

  private async terminateSession(session: TerminalSession): Promise<boolean> {
    const terminated = await terminateTrackedProcess({
      process: session.pty,
      control: this.processControl,
      isClosed: () => session.closed,
    })
    if (terminated && !session.closed) this.onExit(session, null, 9)
    return terminated
  }

  private onExit(
    session: TerminalSession,
    exitCode: number | null,
    signal: number | null,
  ): void {
    if (session.closed) return
    const summary = utf8Tail(session.tail, MAX_SUMMARY_BYTES)
    this.summaries.set(session.ownerId, summary)
    this.finish(session)
    this.options.emitExit(session.ownerId, {
      sessionId: session.sessionId,
      exitCode,
      signal: signal !== null && signal > 0 ? signal : session.sentSignal,
      summary,
    })
  }

  private finish(session: TerminalSession): void {
    if (session.closed) return
    session.closed = true
    for (const timer of session.timers) clearTimeout(timer)
    session.timers = []
    for (const subscription of session.subscriptions) subscription.dispose()
    this.sessions.delete(session.ownerId)
    this.endedSessionIds.set(session.ownerId, session.sessionId)
  }
}
