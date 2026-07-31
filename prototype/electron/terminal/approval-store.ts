import { randomBytes } from "node:crypto"
import { lstat } from "node:fs/promises"
import { join } from "node:path"

export const APPROVED_COMMANDS = [
  ["chapter-00-test", "*StudymateApplicationTests"],
  ["chapter-01-test", "*StudyQueryControllerTest"],
  ["chapter-02-test", "*StudyCrudControllerTest"],
  ["chapter-03-test", "*TodoControllerTest"],
  ["chapter-04-test", "*GlobalExceptionHandlerTest"],
  ["chapter-05-test", "*AuthControllerTest"],
  ["chapter-06-test", "*SecurityFlowTest"],
].map(([commandId, testName]) => ({
  commandId,
  display: `./gradlew test --tests '${testName}'`,
  executable: "./gradlew",
  args: ["test", "--tests", testName],
})) as readonly {
  readonly commandId: string
  readonly display: string
  readonly executable: "./gradlew"
  readonly args: readonly [string, string, string]
}[]

export const APPROVED_COMMAND = APPROVED_COMMANDS[0]!
export type ApprovedCommand = (typeof APPROVED_COMMANDS)[number]

export function approvedCommand(value: {
  readonly commandId: string
  readonly display: string
  readonly executable: string
  readonly args: readonly string[]
}): ApprovedCommand | null {
  return APPROVED_COMMANDS.find((command) =>
    value.commandId === command.commandId
    && value.display === command.display
    && value.executable === command.executable
    && value.args.length === command.args.length
    && value.args.every((arg, index) => arg === command.args[index])
  ) ?? null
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
