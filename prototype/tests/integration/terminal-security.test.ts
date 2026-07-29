import { chmod, mkdtemp, rename, symlink, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { tmpdir } from "node:os"
import { expect, it } from "vitest"
import {
  APPROVED_COMMAND,
  ApprovalStore,
} from "../../electron/terminal/approval-store.js"
import { TerminalService } from "../../electron/terminal/terminal-service.js"

it("revalidates gradlew after approval before spawning", async () => {
  // Given: an approved regular gradlew that is replaced by a symlink.
  const root = await mkdtemp(join(tmpdir(), "study-builder-terminal-swap-"))
  const executable = join(root, "gradlew")
  const moved = join(root, "moved-gradlew")
  await writeFile(executable, "#!/bin/sh\nexit 0\n")
  await chmod(executable, 0o755)
  let spawned = false
  const service = new TerminalService({
    approvals: new ApprovalStore(() => 1_000, () => "token"),
    workspaceRoot: () => root,
    emitData: () => {},
    emitExit: () => {},
    ptyFactory: () => {
      spawned = true
      throw new Error("must not spawn")
    },
  })
  const approval = await service.approve(7, APPROVED_COMMAND)
  expect(approval.ok).toBe(true)
  await rename(executable, moved)
  await symlink(moved, executable)

  // When: the one-use token attempts to start after the swap.
  const started = await service.start(7, {
    approvalToken: "token",
    cols: 120,
    rows: 30,
  })

  // Then: revalidation denies the race before node-pty is called.
  expect(started).toMatchObject({ ok: false, error: { code: "PERMISSION_DENIED" } })
  expect(spawned).toBe(false)
})
