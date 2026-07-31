import { randomBytes } from "node:crypto"
import { lstat } from "node:fs/promises"
import { join } from "node:path"
import { COURSE_APPROVED_COMMANDS } from "./course-approved-commands.js"

export const INTERACTIVE_SHELL_COMMAND = {
  commandId: "interactive-shell",
  display: "Interactive workspace terminal",
  executable: "__workspace_shell__",
  args: [],
} as const

export const APPROVED_COMMANDS = COURSE_APPROVED_COMMANDS

export const APPROVED_COMMAND = APPROVED_COMMANDS[0]!
export type ApprovedCommand =
  | (typeof APPROVED_COMMANDS)[number]
  | typeof INTERACTIVE_SHELL_COMMAND

function sameCommand(
  value: {
    readonly commandId: string
    readonly display: string
    readonly executable: string
    readonly args: readonly string[]
  },
  command: ApprovedCommand,
): boolean {
  return value.commandId === command.commandId
    && value.display === command.display
    && value.executable === command.executable
    && value.args.length === command.args.length
    && value.args.every((arg, index) => arg === command.args[index])
}

export function approvedCommand(value: {
  readonly commandId: string
  readonly display: string
  readonly executable: string
  readonly args: readonly string[]
}): ApprovedCommand | null {
  if (sameCommand(value, INTERACTIVE_SHELL_COMMAND)) {
    return INTERACTIVE_SHELL_COMMAND
  }
  return APPROVED_COMMANDS.find((command) => sameCommand(value, command)) ?? null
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
