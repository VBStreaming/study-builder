import type { ApprovalStore } from "./approval-store.js"
import type { TerminalProcessControl } from "./terminal-process.js"

export type TerminalDataEvent = {
  readonly sessionId: string
  readonly chunk: string
}

export type TerminalExitEvent = {
  readonly sessionId: string
  readonly exitCode: number | null
  readonly signal: number | null
  readonly summary: string
}

export type TerminalPty = {
  readonly pid: number
  readonly onData: (listener: (data: string) => void) => { readonly dispose: () => void }
  readonly onExit: (
    listener: (event: { readonly exitCode: number; readonly signal?: number }) => void,
  ) => { readonly dispose: () => void }
  readonly resize: (cols: number, rows: number) => void
  readonly write?: (data: string) => void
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

export type TerminalSession = {
  readonly ownerId: number
  readonly sessionId: string
  readonly kind: "command" | "shell"
  readonly pty: TerminalPty
  readonly subscriptions: Array<{ readonly dispose: () => void }>
  timers: NodeJS.Timeout[]
  tail: string
  truncated: boolean
  closed: boolean
  sentSignal: number | null
  cleanup: Promise<boolean> | null
}

export type TerminalServiceOptions = {
  readonly approvals: ApprovalStore
  readonly workspaceRoot: () => string | null
  readonly emitData: (ownerId: number, event: TerminalDataEvent) => void
  readonly emitExit: (ownerId: number, event: TerminalExitEvent) => void
  readonly ptyFactory?: PtyFactory
  readonly environment?: NodeJS.ProcessEnv
  readonly platform?: NodeJS.Platform
  readonly setTimer?: typeof setTimeout
  readonly processControl?: TerminalProcessControl
  readonly reportCleanupFailure?: (ownerId: number, sessionId: string) => void
}
