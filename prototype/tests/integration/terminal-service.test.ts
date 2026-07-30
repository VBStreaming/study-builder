import { chmod, mkdtemp, symlink, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { describe, expect, it, vi } from "vitest"
import { ApprovalStore } from "../../electron/terminal/approval-store.js"
import { TerminalService } from "../../electron/terminal/terminal-service.js"
import type {
  PtyFactory,
  TerminalPty,
} from "../../electron/terminal/terminal-service.js"

const COMMAND = {
  commandId: "post-controller-test",
  display: "./gradlew test --tests '*PostControllerTest'",
  executable: "./gradlew",
  args: ["test", "--tests", "*PostControllerTest"],
} as const

async function fixture(exitCode = 0): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "study-builder-terminal-"))
  const executable = join(root, "gradlew")
  await writeFile(
    executable,
    `#!/bin/sh\nprintf 'fixture:%s\\n' "$*"\nexit ${exitCode}\n`,
  )
  await chmod(executable, 0o755)
  return root
}

class FakePty implements TerminalPty {
  readonly pid = 999_999_999
  readonly kills: string[] = []
  readonly resizes: Array<readonly [number, number]> = []
  dataListener: ((data: string) => void) | null = null
  exitListener: ((event: { readonly exitCode: number; readonly signal?: number }) => void) | null = null
  disposed = 0

  onData(listener: (data: string) => void) {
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

  resize(cols: number, rows: number): void {
    this.resizes.push([cols, rows])
  }

  kill(signal = "SIGTERM"): void {
    this.kills.push(signal)
  }

  data(value: string): void {
    this.dataListener?.(value)
  }

  exit(exitCode: number, signal?: number): void {
    this.exitListener?.({ exitCode, ...(signal === undefined ? {} : { signal }) })
  }
}

describe("TerminalService", () => {
  it.each([0, 7])("runs the exact approved command through a real PTY with exit %i", async (exitCode) => {
    // Given: a regular workspace-root gradlew and an explicit approval.
    const root = await fixture(exitCode)
    const data: string[] = []
    const exits: Array<{ readonly exitCode: number | null; readonly summary: string }> = []
    const service = new TerminalService({
      approvals: new ApprovalStore(),
      workspaceRoot: () => root,
      emitData: (_ownerId, event) => data.push(event.chunk),
      emitExit: (_ownerId, event) => exits.push(event),
    })
    const approval = await service.approve(7, COMMAND)
    expect(approval.ok).toBe(true)
    if (!approval.ok) return

    // When: the single-use approval is started.
    const started = await service.start(7, {
      approvalToken: approval.value.approvalToken,
      cols: 120,
      rows: 30,
    })
    expect(started.ok).toBe(true)
    await new Promise<void>((resolve) => {
      const poll = setInterval(() => {
        if (exits.length === 1) {
          clearInterval(poll)
          resolve()
        }
      }, 5)
    })

    // Then: argv reaches the fixture in order and the real exit is emitted.
    expect(data.join("")).toContain("fixture:test --tests *PostControllerTest")
    expect(exits).toEqual([
      expect.objectContaining({ exitCode }),
    ])
    await service.dispose()
  })

  it("rejects every executable or argv other than the fixed workspace command", async () => {
    // Given: a selected workspace with a valid gradlew.
    const root = await fixture()
    const service = new TerminalService({
      approvals: new ApprovalStore(),
      workspaceRoot: () => root,
      emitData: () => {},
      emitExit: () => {},
    })

    // When: PATH and near-match commands request approval.
    const pathCommand = await service.approve(7, {
      ...COMMAND,
      executable: "gradle",
    })
    const mismatchedArgs = await service.approve(7, {
      ...COMMAND,
      args: ["test"],
    })

    // Then: neither command receives a token.
    expect(pathCommand).toMatchObject({ ok: false, error: { code: "PERMISSION_DENIED" } })
    expect(mismatchedArgs).toMatchObject({ ok: false, error: { code: "PERMISSION_DENIED" } })
  })

  it("rejects a workspace-root gradlew symlink", async () => {
    // Given: a workspace whose gradlew points to another regular file.
    const root = await mkdtemp(join(tmpdir(), "study-builder-terminal-link-"))
    const target = join(root, "real-gradlew")
    await writeFile(target, "#!/bin/sh\nexit 0\n")
    await symlink(target, join(root, "gradlew"))
    const service = new TerminalService({
      approvals: new ApprovalStore(),
      workspaceRoot: () => root,
      emitData: () => {},
      emitExit: () => {},
    })

    // When: the otherwise exact command requests approval.
    const result = await service.approve(7, COMMAND)

    // Then: the symlink never receives an execution token.
    expect(result).toMatchObject({ ok: false, error: { code: "PERMISSION_DENIED" } })
  })

  it("spawns with exact cwd argv dimensions and the reduced environment", async () => {
    // Given: a command fixture, fake PTY, and environment containing a secret.
    const root = await fixture()
    const child = new FakePty()
    let receipt: Parameters<PtyFactory> | null = null
    const factory: PtyFactory = (...parameters) => {
      receipt = parameters
      return child
    }
    let tokenIndex = 0
    const service = new TerminalService({
      approvals: new ApprovalStore(() => 1_000, () => {
        tokenIndex += 1
        return tokenIndex === 1 ? "first-token" : "second-token"
      }),
      workspaceRoot: () => root,
      emitData: () => {},
      emitExit: () => {},
      ptyFactory: factory,
      environment: {
        PATH: "/bin",
        HOME: "/home/student",
        LANG: "ko_KR.UTF-8",
        TERM: "host-term",
        COLORTERM: "host-color",
        PROVIDER_API_KEY: "must-not-leak",
      },
    })
    const approval = await service.approve(7, COMMAND)
    const secondApproval = await service.approve(7, COMMAND)
    expect(approval.ok).toBe(true)
    expect(secondApproval.ok).toBe(true)
    if (!approval.ok || !secondApproval.ok) return

    // When: the approval starts with the default dimensions.
    const started = await service.start(7, {
      approvalToken: approval.value.approvalToken,
      cols: 120,
      rows: 30,
    })
    const duplicate = await service.start(7, {
      approvalToken: secondApproval.value.approvalToken,
      cols: 120,
      rows: 30,
    })

    // Then: no shell, PATH search, or non-allowlisted environment reaches PTY.
    expect(started.ok).toBe(true)
    expect(duplicate).toMatchObject({ ok: false, error: { code: "CONFLICT" } })
    expect(receipt).toEqual([
      join(root, "gradlew"),
      ["test", "--tests", "*PostControllerTest"],
      {
        name: "xterm-256color",
        cols: 120,
        rows: 30,
        cwd: root,
        env: {
          PATH: "/bin",
          HOME: "/home/student",
          LANG: "ko_KR.UTF-8",
          TERM: "xterm-256color",
          COLORTERM: "truecolor",
        },
      },
    ])
    await service.dispose()
  })

  it("bounds chunks and the UTF-8-safe persisted summary", async () => {
    // Given: a fake active PTY and output larger than both caps.
    const root = await fixture()
    const child = new FakePty()
    const chunks: string[] = []
    const exits: Array<{ readonly summary: string }> = []
    const service = new TerminalService({
      approvals: new ApprovalStore(() => 1_000, () => "token"),
      workspaceRoot: () => root,
      emitData: (_ownerId, event) => chunks.push(event.chunk),
      emitExit: (_ownerId, event) => exits.push(event),
      ptyFactory: () => child,
    })
    await service.approve(7, COMMAND)
    await service.start(7, { approvalToken: "token", cols: 120, rows: 30 })

    // When: multi-byte output exceeds one MiB and the process exits nonzero.
    child.data(`old-${"가".repeat(400_000)}-tail`)
    child.exit(3, 15)

    // Then: delivery chunks and summary stay bounded without broken code points.
    expect(chunks.every((chunk) => Buffer.byteLength(chunk) <= 64 * 1_024)).toBe(true)
    expect(Buffer.byteLength(exits[0]?.summary ?? "")).toBeLessThanOrEqual(64 * 1_024)
    expect(exits[0]?.summary).toContain("-tail")
    expect(exits[0]?.summary).not.toContain("\uFFFD")
  })

  it("resizes exact edges and escalates cancel without leaking timers", async () => {
    // Given: a fake active PTY under fake time.
    vi.useFakeTimers()
    const root = await fixture()
    const child = new FakePty()
    const service = new TerminalService({
      approvals: new ApprovalStore(() => 1_000, () => "token"),
      workspaceRoot: () => root,
      emitData: () => {},
      emitExit: () => {},
      ptyFactory: () => child,
    })
    await service.approve(7, COMMAND)
    const started = await service.start(7, {
      approvalToken: "token",
      cols: 20,
      rows: 5,
    })
    expect(started.ok).toBe(true)
    if (!started.ok) return

    // When: the PTY is resized to the opposite bounds and cancellation advances.
    await service.resize(7, { sessionId: started.value.sessionId, cols: 400, rows: 200 })
    await service.cancel(7, { sessionId: started.value.sessionId })
    await vi.advanceTimersByTimeAsync(2_000)
    await vi.advanceTimersByTimeAsync(2_000)
    child.exit(130, 2)
    const repeatedCancel = await service.cancel(7, {
      sessionId: started.value.sessionId,
    })

    // Then: signals are ordered and listeners/timers are cleaned exactly once.
    expect(child.resizes).toEqual([[400, 200]])
    expect(child.kills).toEqual(["SIGINT", "SIGTERM", "SIGKILL"])
    expect(child.disposed).toBe(2)
    expect(vi.getTimerCount()).toBe(0)
    expect(repeatedCancel).toEqual({
      ok: true,
      value: { sessionId: started.value.sessionId, stopped: false },
    })
    vi.useRealTimers()
  })

})
