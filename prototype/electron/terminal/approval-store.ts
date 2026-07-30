import { randomBytes } from "node:crypto"
import { lstat } from "node:fs/promises"
import { join } from "node:path"

export const APPROVED_COMMAND = {
  commandId: "post-controller-test",
  display: "./gradlew test --tests '*PostControllerTest'",
  executable: "./gradlew",
  args: ["test", "--tests", "*PostControllerTest"],
} as const

export type ApprovedCommand = typeof APPROVED_COMMAND

export function isApprovedCommand(value: {
  readonly commandId: string
  readonly display: string
  readonly executable: string
  readonly args: readonly string[]
}): value is ApprovedCommand {
  return value.commandId === APPROVED_COMMAND.commandId
    && value.display === APPROVED_COMMAND.display
    && value.executable === APPROVED_COMMAND.executable
    && value.args.length === APPROVED_COMMAND.args.length
    && value.args.every((arg, index) => arg === APPROVED_COMMAND.args[index])
}

export async function approvedExecutable(
  workspaceRoot: string,
): Promise<string | null> {
  const executable = join(workspaceRoot, "gradlew")
  try {
    const stats = await lstat(executable)
    return stats.isFile() && !stats.isSymbolicLink() ? executable : null
  } catch (error) {
    if (error instanceof Error) return null
    throw error
  }
}

type Approval = {
  readonly ownerId: number
  readonly workspaceRoot: string
  readonly command: ApprovedCommand
  readonly expiresAt: number
}

export class ApprovalStore {
  readonly approvals = new Map<string, Approval>()

  constructor(
    private readonly now: () => number = Date.now,
    private readonly token: () => string =
      () => randomBytes(32).toString("base64url"),
  ) {}

  create(
    ownerId: number,
    workspaceRoot: string,
    command: ApprovedCommand,
  ): { readonly approvalToken: string; readonly expiresAt: number } {
    for (const [token, approval] of this.approvals) {
      if (approval.expiresAt <= this.now()) this.approvals.delete(token)
    }
    const approvalToken = this.token()
    const expiresAt = this.now() + 60_000
    this.approvals.set(approvalToken, {
      ownerId,
      workspaceRoot,
      command,
      expiresAt,
    })
    return { approvalToken, expiresAt }
  }

  consume(
    approvalToken: string,
    ownerId: number,
    workspaceRoot: string,
  ): ApprovedCommand | null {
    const approval = this.approvals.get(approvalToken)
    this.approvals.delete(approvalToken)
    if (
      approval === undefined
      || approval.expiresAt <= this.now()
      || approval.ownerId !== ownerId
      || approval.workspaceRoot !== workspaceRoot
    ) {
      return null
    }
    return approval.command
  }

  clearOwner(ownerId: number): void {
    for (const [token, approval] of this.approvals) {
      if (approval.ownerId === ownerId) this.approvals.delete(token)
    }
  }

  clear(): void {
    this.approvals.clear()
  }
}
