import { describe, expect, it } from "vitest"
import {
  APPROVED_COMMAND,
  APPROVED_COMMANDS,
  ApprovalStore,
  approvedCommand,
} from "../../electron/terminal/approval-store.js"
import { practiceSteps } from "../../src/practice/practiceData.js"

describe("ApprovalStore", () => {
  it("allows only the eighteen section-level course verification commands", () => {
    expect(APPROVED_COMMANDS).toHaveLength(18)
    expect(practiceSteps.map((step) => step.command)).toEqual(APPROVED_COMMANDS)
    expect(APPROVED_COMMANDS.every((command) => approvedCommand(command) === command)).toBe(true)
    expect(approvedCommand({
      ...APPROVED_COMMAND,
      args: ["test"],
    })).toBeNull()
  })

  it("creates a cryptographic 32-byte base64url token bound for 60 seconds", () => {
    // Given: the production random-token source and a fixed clock.
    const store = new ApprovalStore(() => 1_000)

    // When: a command approval is created.
    const approval = store.create(9, "/workspace", APPROVED_COMMAND)

    // Then: the token decodes to 32 bytes and has the exact TTL.
    expect(Buffer.from(approval.approvalToken, "base64url")).toHaveLength(32)
    expect(approval.expiresAt).toBe(61_000)
  })

  it("atomically consumes a matching token only once", () => {
    // Given: a deterministic approval token.
    const store = new ApprovalStore(() => 1_000, () => "token")
    store.create(9, "/workspace", APPROVED_COMMAND)

    // When: the token is consumed twice.
    const first = store.consume("token", 9, "/workspace")
    const second = store.consume("token", 9, "/workspace")

    // Then: only the first consume returns the bound command.
    expect(first).toEqual(APPROVED_COMMAND)
    expect(second).toBeNull()
  })

  it.each([
    ["expired", 61_001, 9, "/workspace"],
    ["wrong owner", 1_000, 10, "/workspace"],
    ["wrong workspace", 1_000, 9, "/other"],
  ])("rejects and consumes a %s token", (_case, consumedAt, ownerId, root) => {
    // Given: an approval whose consuming context changes.
    let now = 1_000
    const store = new ApprovalStore(() => now, () => "token")
    store.create(9, "/workspace", APPROVED_COMMAND)
    now = consumedAt

    // When: the changed context consumes the token.
    const mismatch = store.consume("token", ownerId, root)

    // Then: access is denied and the token cannot be retried.
    expect(mismatch).toBeNull()
    expect(store.consume("token", 9, "/workspace")).toBeNull()
  })

  it.each([
    [59_999, true],
    [60_000, false],
    [60_001, false],
  ])("treats a token consumed after %i ms as valid=%s", (elapsed, valid) => {
    // Given: an approval created at a fixed instant.
    let now = 1_000
    const store = new ApprovalStore(() => now, () => "token")
    store.create(9, "/workspace", APPROVED_COMMAND)

    // When: the token is consumed around the exact expiry boundary.
    now += elapsed
    const command = store.consume("token", 9, "/workspace")

    // Then: only a token strictly younger than 60 seconds remains valid.
    expect(command === APPROVED_COMMAND).toBe(valid)
  })

  it("prunes an existing token at its exact expiry instant", () => {
    // Given: an approval that reaches its exact expiry.
    let now = 1_000
    let index = 0
    const store = new ApprovalStore(() => now, () => `token-${index += 1}`)
    store.create(9, "/workspace", APPROVED_COMMAND)
    now = 61_000

    // When: a new approval triggers stale-token cleanup.
    store.create(9, "/workspace", APPROVED_COMMAND)

    // Then: the token expiring at this instant is removed.
    expect(store.approvals.has("token-1")).toBe(false)
    expect(store.approvals.has("token-2")).toBe(true)
  })
})
