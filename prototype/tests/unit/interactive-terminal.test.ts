import { describe, expect, it } from "vitest"
import {
  ApprovalStore,
  INTERACTIVE_SHELL_COMMAND,
} from "../../electron/terminal/approval-store.js"
import { TerminalService } from "../../electron/terminal/terminal-service.js"
import type { TerminalPty } from "../../electron/terminal/terminal-types.js"

describe("interactive terminal", () => {
  it("opens an owned workspace shell and forwards renderer input to the PTY", async () => {
    const writes: string[] = []
    const pty: TerminalPty = {
      pid: 42,
      onData: () => ({ dispose() {} }),
      onExit: () => ({ dispose() {} }),
      resize() {},
      write(data) {
        writes.push(data)
      },
      kill() {},
    }
    const service = new TerminalService({
      approvals: new ApprovalStore(() => 1, () => "shell-token"),
      workspaceRoot: () => "C:\\workspace",
      platform: "win32",
      environment: { COMSPEC: "cmd.exe" },
      ptyFactory: () => pty,
      emitData() {},
      emitExit() {},
    })

    const approval = await service.approve(7, INTERACTIVE_SHELL_COMMAND)
    expect(approval.ok).toBe(true)
    if (!approval.ok) return
    const started = await service.start(7, {
      approvalToken: approval.value.approvalToken,
      cols: 100,
      rows: 30,
    })
    expect(started.ok).toBe(true)
    if (!started.ok) return

    const input = service.input(7, {
      sessionId: started.value.sessionId,
      data: "./gradlew tasks\r",
    })

    expect(input).toMatchObject({ ok: true })
    expect(writes).toEqual(["./gradlew tasks\r"])
    expect(service.input(8, {
      sessionId: started.value.sessionId,
      data: "ignored",
    })).toMatchObject({
      ok: false,
      error: { code: "PERMISSION_DENIED" },
    })
  })
})
