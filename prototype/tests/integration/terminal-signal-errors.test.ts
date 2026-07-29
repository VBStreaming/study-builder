import { chmod, mkdtemp, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it, vi } from "vitest"
import { APPROVED_COMMAND, ApprovalStore } from "../../electron/terminal/approval-store.js"
import {
  TerminalService,
  type TerminalPty,
} from "../../electron/terminal/terminal-service.js"

class SignalErrorPty implements TerminalPty {
  readonly pid = 51_515
  readonly kills: string[] = []
  dataListener: ((value: string) => void) | null = null
  exitListener: ((event: { readonly exitCode: number; readonly signal?: number }) => void) | null = null
  disposed = 0

  constructor(private readonly throwingSignal: string) {}

  onData(listener: (value: string) => void) {
    this.dataListener = listener
    return { dispose: () => {
      this.disposed += 1
      this.dataListener = null
    } }
  }

  onExit(listener: (event: { readonly exitCode: number; readonly signal?: number }) => void) {
    this.exitListener = listener
    return { dispose: () => {
      this.disposed += 1
      this.exitListener = null
    } }
  }

  resize(): void {}

  kill(signal = "SIGTERM"): void {
    this.kills.push(signal)
    if (signal === this.throwingSignal) throw new Error(`kill failed: ${signal}`)
  }
}

async function activeService(child: SignalErrorPty): Promise<{
  readonly service: TerminalService
  readonly sessionId: string
}> {
  const root = await mkdtemp(join(tmpdir(), "study-builder-signal-error-"))
  const executable = join(root, "gradlew")
  await writeFile(executable, "#!/bin/sh\nexit 0\n")
  await chmod(executable, 0o755)
  const approvals = new ApprovalStore(() => 1_000, () => "token")
  approvals.create(7, root, APPROVED_COMMAND)
  const service = new TerminalService({
    approvals,
    workspaceRoot: () => root,
    emitData: () => {},
    emitExit: () => {},
    ptyFactory: () => child,
    processControl: {
      kill: () => {},
      isAlive: () => false,
      wait: async () => {},
    },
  })
  const started = await service.start(7, {
    approvalToken: "token",
    cols: 120,
    rows: 30,
  })
  if (!started.ok) throw new Error("fixture failed to start")
  return { service, sessionId: started.value.sessionId }
}

describe("TerminalService signal errors", () => {
  it.each(["SIGINT", "SIGTERM", "SIGKILL"])(
    "normalizes and cleans when %s throws after the child is dead",
    async (throwingSignal) => {
      // Given: an active PTY that throws for one cancellation signal.
      vi.useFakeTimers()
      try {
        const child = new SignalErrorPty(throwingSignal)
        const { service, sessionId } = await activeService(child)

        // When: cancellation reaches the throwing signal and dead probe.
        const cancelled = await service.cancel(7, { sessionId })
        await vi.advanceTimersByTimeAsync(4_000)

        // Then: the error is normalized and confirmed-dead resources release once.
        if (throwingSignal === "SIGINT") {
          expect(cancelled).toMatchObject({ ok: false, error: { code: "PROCESS_ERROR" } })
        } else {
          expect(cancelled).toMatchObject({ ok: true, value: { stopped: true } })
        }
        expect(child.kills).toEqual(["SIGINT", "SIGTERM", "SIGKILL"])
        expect(service.sessions.size).toBe(0)
        expect(child.disposed).toBe(2)
        expect(child.dataListener).toBeNull()
        expect(child.exitListener).toBeNull()
        expect(vi.getTimerCount()).toBe(0)
      } finally {
        vi.useRealTimers()
      }
    },
  )

  it("normalizes shutdown SIGKILL after a dead liveness probe", async () => {
    // Given: an active PTY whose shutdown SIGKILL throws after it is dead.
    const child = new SignalErrorPty("SIGKILL")
    const { service } = await activeService(child)

    // When: application disposal verifies the absent child.
    const cleaned = await service.dispose()

    // Then: the confirmed-dead session is released without a thrown error.
    expect(cleaned).toBe(true)
    expect(child.kills).toEqual(["SIGKILL"])
    expect(service.sessions.size).toBe(0)
    expect(child.disposed).toBe(2)
  })
})
