import { chmod, mkdtemp, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it, vi } from "vitest"
import { APPROVED_COMMAND, ApprovalStore } from "../../electron/terminal/approval-store.js"
import {
  TerminalService,
  type TerminalPty,
} from "../../electron/terminal/terminal-service.js"

type ProcessControl = {
  readonly kill: (pid: number, signal: "SIGKILL") => void
  readonly isAlive: (pid: number) => boolean
  readonly wait: (milliseconds: number) => Promise<void>
}

class LivenessPty implements TerminalPty {
  readonly pid = 42_424
  readonly kills: string[] = []
  dataListener: ((value: string) => void) | null = null
  exitListener: ((event: { readonly exitCode: number; readonly signal?: number }) => void) | null = null

  constructor(private readonly throwSigkill = true) {}

  onData(listener: (value: string) => void) {
    this.dataListener = listener
    return { dispose: () => {
      this.dataListener = null
    } }
  }

  onExit(listener: (event: { readonly exitCode: number; readonly signal?: number }) => void) {
    this.exitListener = listener
    return { dispose: () => {
      this.exitListener = null
    } }
  }

  resize(): void {}

  kill(signal = "SIGTERM"): void {
    this.kills.push(signal)
    if (signal === "SIGKILL" && this.throwSigkill) {
      throw new Error("PTY SIGKILL failed")
    }
  }

  exit(): void {
    this.exitListener?.({ exitCode: 137, signal: 9 })
  }
}

async function startSession(
  child: LivenessPty,
  processControl: ProcessControl,
  reportCleanupFailure: (ownerId: number, sessionId: string) => void = () => {},
): Promise<{ readonly service: TerminalService; readonly sessionId: string }> {
  const root = await mkdtemp(join(tmpdir(), "study-builder-liveness-"))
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
    processControl,
    reportCleanupFailure,
  })
  const started = await service.start(7, {
    approvalToken: "token",
    cols: 120,
    rows: 30,
  })
  if (!started.ok) throw new Error("fixture failed to start")
  return { service, sessionId: started.value.sessionId }
}

describe("TerminalService tracked process cleanup", () => {
  it("retains a live session when PTY and OS SIGKILL both fail", async () => {
    // Given: a live PTY whose own and OS-level SIGKILL attempts fail.
    vi.useFakeTimers()
    try {
      const child = new LivenessPty()
      const osKills: number[] = []
      const reportCleanupFailure = vi.fn()
      const { service, sessionId } = await startSession(child, {
        kill: (pid) => {
          osKills.push(pid)
          throw new Error("OS SIGKILL failed")
        },
        isAlive: () => true,
        wait: async () => {},
      }, reportCleanupFailure)

      // When: cancellation reaches its final bounded SIGKILL cleanup.
      await service.cancel(7, { sessionId })
      await vi.advanceTimersByTimeAsync(4_000)

      // Then: the still-live child and its listeners remain tracked.
      expect(osKills.length).toBeGreaterThan(0)
      expect(service.sessions.size).toBe(1)
      expect(child.dataListener).not.toBeNull()
      expect(child.exitListener).not.toBeNull()
      expect(reportCleanupFailure).toHaveBeenCalledWith(7, sessionId)
    } finally {
      vi.useRealTimers()
    }
  })

  it("cleans after OS fallback produces the real PTY exit", async () => {
    // Given: PTY SIGKILL throws but OS SIGKILL makes the PTY emit exit.
    vi.useFakeTimers()
    try {
      const child = new LivenessPty()
      const osKills: number[] = []
      const { service, sessionId } = await startSession(child, {
        kill: (pid) => {
          osKills.push(pid)
          child.exit()
        },
        isAlive: () => true,
        wait: async () => {},
      })

      // When: final cancellation falls back to the child PID.
      await service.cancel(7, { sessionId })
      await vi.advanceTimersByTimeAsync(4_000)

      // Then: actual onExit releases the tracked session and listeners.
      expect(osKills).toEqual([child.pid])
      expect(service.sessions.size).toBe(0)
      expect(child.dataListener).toBeNull()
      expect(child.exitListener).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it("cleans when OS fallback reports ESRCH", async () => {
    // Given: PTY SIGKILL throws and the OS reports that its PID is absent.
    vi.useFakeTimers()
    try {
      const child = new LivenessPty()
      const missing = Object.assign(new Error("missing"), { code: "ESRCH" })
      const osKills: number[] = []
      const { service, sessionId } = await startSession(child, {
        kill: (pid) => {
          osKills.push(pid)
          throw missing
        },
        isAlive: () => true,
        wait: async () => {},
      })

      // When: final cancellation falls back to the missing child PID.
      await service.cancel(7, { sessionId })
      await vi.advanceTimersByTimeAsync(4_000)

      // Then: ESRCH proves the child is gone before releasing its handle.
      expect(osKills).toEqual([child.pid])
      expect(service.sessions.size).toBe(0)
      expect(child.exitListener).toBeNull()
    } finally {
      vi.useRealTimers()
    }
  })

  it("awaits a liveness change before disposal reports success", async () => {
    // Given: cleanup remains alive until a controlled retry boundary.
    const child = new LivenessPty()
    let alive = true
    let releaseWait: () => void = () => {}
    const { service } = await startSession(child, {
      kill: () => {},
      isAlive: () => alive,
      wait: () => new Promise<void>((resolve) => {
        releaseWait = resolve
      }),
    })

    // When: disposal starts, then the probe becomes dead before retry.
    const disposal = service.dispose()
    let settled = false
    void disposal.then(() => {
      settled = true
    })
    await Promise.resolve()
    expect(settled).toBe(false)
    expect(service.sessions.size).toBe(1)
    alive = false
    releaseWait()

    // Then: disposal resolves only after the dead probe releases the handle.
    await expect(disposal).resolves.toBe(true)
    expect(service.sessions.size).toBe(0)
  })

  it("reports failed disposal while retaining a live child", async () => {
    // Given: every bounded PTY and OS termination attempt leaves the PID alive.
    const child = new LivenessPty()
    const { service } = await startSession(child, {
      kill: () => {
        throw new Error("OS SIGKILL failed")
      },
      isAlive: () => true,
      wait: async () => {},
    })

    // When: bounded disposal exhausts every retry.
    const cleaned = await service.dispose()

    // Then: failure is explicit and the live process remains tracked.
    expect(cleaned).toBe(false)
    expect(service.sessions.size).toBe(1)
    expect(child.exitListener).not.toBeNull()
  })
})
