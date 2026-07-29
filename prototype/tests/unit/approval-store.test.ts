import { describe, expect, it } from "vitest"
import {
  APPROVED_COMMAND,
  ApprovalStore,
} from "../../electron/terminal/approval-store.js"

describe("ApprovalStore", () => {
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
})
