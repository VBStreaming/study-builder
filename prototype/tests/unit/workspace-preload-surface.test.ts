import { createRequire } from "node:module"
import { describe, expect, it } from "vitest"
import {
  EVENT_VALIDATORS,
  createOwnedEventSubscription,
} from "../../electron/ipc/event-validate.js"

type ContractModule = {
  readonly IPC_CONTRACTS: readonly {
    readonly member: string
    readonly kind: "invoke" | "event"
  }[]
}

const Contracts: ContractModule = createRequire(import.meta.url)(
  "../../electron/ipc/contracts.cts",
)

describe("Workspace preload surface", () => {
  it("defines exactly 43 fixed capabilities including recent workspace restoration", () => {
    // Given: the authoritative contract used by main and preload.
    const members = Contracts.IPC_CONTRACTS.map(({ member }) => member)

    // When: the public workspace additions are selected.
    const additions = members.filter((member) =>
      [
        "file.create",
        "workspace.restore",
        "workspace.createDirectory",
        "workspace.rename",
        "workspace.trash",
        "workspace.watch",
        "workspace.unwatch",
        "workspace.initializeTemplate",
        "environment.inspect",
        "provider.authStatus",
        "provider.login",
        "workspace.onDidChange",
      ].includes(member),
    )

    // Then: all eleven exist exactly once and the complete surface stays closed.
    expect(additions).toHaveLength(12)
    expect(new Set(members).size).toBe(43)
    expect(members).toHaveLength(43)
  })

  it("rejects malformed watcher events and filters ownership and sequence", () => {
    // Given: one owned monotonic watcher subscription.
    const valid = {
      watchId: "watch_1",
      sequence: 0,
      changes: [{ kind: "changed", relativePath: "src/main.ts", revision: 1 }],
    }
    const received: number[] = []
    const subscription = createOwnedEventSubscription(
      "watch_1",
      (event: { readonly watchId: string; readonly sequence: number }) => event.watchId,
      "monotonic",
      (event) => received.push(event.sequence),
      () => undefined,
      (event) => event.sequence,
    )

    // When: valid, duplicate, foreign, oversized, and path-escape events cross the boundary.
    const parsed = EVENT_VALIDATORS["workspace.onDidChange"](valid)
    if (parsed.ok) {
      subscription.dispatch(parsed.value)
      subscription.dispatch(parsed.value)
    }
    const foreign = EVENT_VALIDATORS["workspace.onDidChange"]({ ...valid, watchId: "watch_2" })
    if (foreign.ok) subscription.dispatch(foreign.value)
    const invalid = [
      EVENT_VALIDATORS["workspace.onDidChange"]({ ...valid, extra: true }),
      EVENT_VALIDATORS["workspace.onDidChange"]({
        ...valid,
        changes: Array.from({ length: 257 }, () => valid.changes[0]),
      }),
      EVENT_VALIDATORS["workspace.onDidChange"]({
        ...valid,
        changes: [{ kind: "changed", relativePath: "../secret" }],
      }),
    ]

    // Then: React receives only one owned monotonic validated batch.
    expect(received).toEqual([0])
    expect(invalid.every((result) => !result.ok)).toBe(true)
  })
})
