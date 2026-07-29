import { createRequire } from "node:module"
import {
  IpcContractError,
  providerFailure,
  toPublicFailure,
} from "../../electron/ipc/errors.js"
import {
  createOwnedEventSubscription,
  INPUT_VALIDATORS,
  validateAssistantPreview,
  validateProviderSave,
  validateTerminalResize,
} from "../../electron/ipc/validate.js"
import { describe, expect, it } from "vitest"

type ContractRow = {
  readonly member: string
  readonly channel: string
  readonly kind: "invoke" | "event"
  readonly payload: readonly string[]
  readonly success: readonly string[]
  readonly prerequisite: string
  readonly failures: readonly string[]
  readonly cancellation: string
}
type ContractModule = {
  readonly BOUNDS: Readonly<Record<string, unknown>>
  readonly ERROR_CODES: readonly string[]
  readonly IPC_CONTRACTS: readonly ContractRow[]
}

const Contracts: ContractModule = createRequire(import.meta.url)(
  "../../electron/ipc/contracts.cts",
)

const EXPECTED_ROWS = [
  ["appState.get", "sb:app-state:get", [], ["revision", "state"]],
  ["appState.update", "sb:app-state:update", ["expectedRevision", "patch"], ["revision", "state"]],
  ["wiki.list", "sb:wiki:list", ["bookId"], ["documents"]],
  ["wiki.get", "sb:wiki:get", ["documentId"], ["revision", "document"]],
  ["wiki.create", "sb:wiki:create", ["bookId", "title", "blocks"], ["revision", "document"]],
  ["wiki.update", "sb:wiki:update", ["documentId", "expectedRevision", "title", "blocks"], ["revision", "document"]],
  ["wiki.remove", "sb:wiki:remove", ["documentId", "expectedRevision", "confirmed"], ["documentId"]],
  ["wiki.savePracticeNote", "sb:wiki:save-practice-note", ["documentId", "expectedRevision", "anchorId", "note", "runSummary"], ["revision", "document"]],
  ["workspace.pick", "sb:workspace:pick", [], ["grant|null"]],
  ["workspace.tree", "sb:workspace:tree", ["relativePath", "maxDepth"], ["entries"]],
  ["file.read", "sb:file:read", ["relativePath"], ["relativePath", "content", "revision"]],
  ["file.write", "sb:file:write", ["relativePath", "content", "expectedRevision", "confirmed"], ["relativePath", "revision"]],
  ["terminal.approve", "sb:terminal:approve", ["commandId", "display", "executable", "args"], ["approvalToken", "expiresAt"]],
  ["terminal.start", "sb:terminal:start", ["approvalToken", "cols", "rows"], ["sessionId"]],
  ["terminal.resize", "sb:terminal:resize", ["sessionId", "cols", "rows"], ["sessionId"]],
  ["terminal.cancel", "sb:terminal:cancel", ["sessionId"], ["sessionId", "stopped"]],
  ["terminal.onData", "sb:terminal:data", ["sessionId", "chunk"], ["unsubscribe"]],
  ["terminal.onExit", "sb:terminal:exit", ["sessionId", "exitCode", "signal", "summary"], ["unsubscribe"]],
  ["provider.list", "sb:provider:list", [], ["providers"]],
  ["provider.save", "sb:provider:save", ["id?", "name", "type", "baseUrl", "model", "apiKey?", "persistKey", "sessionOnlyConfirmed"], ["provider"]],
  ["provider.test", "sb:provider:test", ["providerId", "requestId"], ["requestId", "latencyMs", "model"]],
  ["provider.cancelTest", "sb:provider:cancel-test", ["requestId"], ["requestId", "cancelled"]],
  ["provider.setDefault", "sb:provider:set-default", ["providerId"], ["provider"]],
  ["provider.remove", "sb:provider:remove", ["providerId", "confirmed"], ["providerId"]],
  ["provider.replaceKey", "sb:provider:replace-key", ["providerId", "apiKey", "persistKey", "sessionOnlyConfirmed"], ["provider"]],
  ["provider.clearKey", "sb:provider:clear-key", ["providerId", "confirmed"], ["provider"]],
  ["assistant.preview", "sb:assistant:preview", ["relativePath", "prompt"], ["previewToken", "expiresAt", "manifest", "byteCount"]],
  ["assistant.start", "sb:assistant:start", ["previewToken", "requestId"], ["requestId"]],
  ["assistant.cancel", "sb:assistant:cancel", ["requestId"], ["requestId", "cancelled"]],
  ["assistant.onChunk", "sb:assistant:chunk", ["requestId", "sequence", "text"], ["unsubscribe"]],
  ["assistant.onEnd", "sb:assistant:end", ["requestId", "outcome", "proposal?"], ["unsubscribe"]],
] as const

describe("IPC contracts", () => {
  it("defines exactly every public method and event", () => {
    // Given: the authoritative 31-row preload table.
    const publicRows = Contracts.IPC_CONTRACTS.map(
      ({ member, channel, payload, success }) => [
        member,
        channel,
        payload,
        success,
      ],
    )

    // When: the executable table is projected to its public surface.
    const channels = Contracts.IPC_CONTRACTS.map(({ channel }) => channel)

    // Then: every row and fixed channel is exact and unique.
    expect(publicRows).toEqual(EXPECTED_ROWS)
    expect(new Set(channels).size).toBe(31)
    expect(Contracts.IPC_CONTRACTS.filter(({ kind }) => kind === "invoke")).toHaveLength(27)
    expect(Contracts.IPC_CONTRACTS.filter(({ kind }) => kind === "event")).toHaveLength(4)
  })

  it("records every bound, prerequisite, failure, and cancellation contract", () => {
    // Given: each executable row and the shared bounds.
    const knownCodes = new Set<string>(Contracts.ERROR_CODES)

    // When: row metadata is checked as boundary policy.
    const failuresAreKnown = Contracts.IPC_CONTRACTS.every(({ failures }) =>
      failures.every((code) => knownCodes.has(code)),
    )

    // Then: bounds are exact and every row has explicit policy.
    expect(Contracts.BOUNDS).toEqual({
      id: 64,
      name: 80,
      title: 200,
      relativePath: 1_024,
      textFileBytes: 2_097_152,
      treeDepth: 20,
      treeEntries: 10_000,
      prompt: 16_000,
      terminalCols: { min: 20, max: 400 },
      terminalRows: { min: 5, max: 200 },
      providerUrl: 2_048,
      model: 200,
      apiKey: 8_192,
      wikiBlocks: 500,
      wikiDocumentBytes: 1_048_576,
      terminalArgs: 32,
      terminalArg: 1_024,
      eventChunkBytes: 65_536,
      proposalBytes: 2_097_152,
    })
    expect(failuresAreKnown).toBe(true)
    expect(Contracts.IPC_CONTRACTS.every(({ prerequisite }) => prerequisite.length > 0)).toBe(true)
    expect(Contracts.IPC_CONTRACTS.every(({ cancellation }) => cancellation.length > 0)).toBe(true)
    expect(Contracts.IPC_CONTRACTS.filter(({ cancellation }) => cancellation === "idempotent").map(({ member }) => member)).toEqual([
      "terminal.cancel",
      "provider.cancelTest",
      "assistant.cancel",
    ])
  })

  it("accepts valid capability payloads", () => {
    // Given: one valid payload for every capability that accepts input.
    const block = { id: "block_1", type: "paragraph", content: "본문" }
    const cases = [
      [INPUT_VALIDATORS["appState.update"], { expectedRevision: 0, patch: { screen: "home" } }],
      [INPUT_VALIDATORS["wiki.list"], { bookId: "book_1" }],
      [INPUT_VALIDATORS["wiki.get"], { documentId: "doc_1" }],
      [INPUT_VALIDATORS["wiki.create"], { bookId: "book_1", title: "제목", blocks: [block] }],
      [INPUT_VALIDATORS["wiki.update"], { documentId: "doc_1", expectedRevision: 1, title: "제목", blocks: [block] }],
      [INPUT_VALIDATORS["wiki.remove"], { documentId: "doc_1", expectedRevision: 1, confirmed: true }],
      [INPUT_VALIDATORS["wiki.savePracticeNote"], { documentId: "doc_1", expectedRevision: 1, anchorId: "block_1", note: "노트", runSummary: "통과" }],
      [INPUT_VALIDATORS["workspace.tree"], { relativePath: "", maxDepth: 20 }],
      [INPUT_VALIDATORS["file.read"], { relativePath: "src/main.ts" }],
      [INPUT_VALIDATORS["file.write"], { relativePath: "src/main.ts", content: "text", expectedRevision: 1, confirmed: true }],
      [INPUT_VALIDATORS["terminal.approve"], { commandId: "cmd_1", display: "npm test", executable: "npm", args: ["test"] }],
      [INPUT_VALIDATORS["terminal.start"], { approvalToken: "approval_1", cols: 80, rows: 24 }],
      [INPUT_VALIDATORS["terminal.resize"], { sessionId: "session_1", cols: 400, rows: 200 }],
      [INPUT_VALIDATORS["terminal.cancel"], { sessionId: "session_1" }],
      [INPUT_VALIDATORS["provider.save"], { name: "로컬", type: "openai-compatible", baseUrl: "http://localhost:11434/v1", model: "model", persistKey: false, sessionOnlyConfirmed: true }],
      [INPUT_VALIDATORS["provider.test"], { providerId: "provider_1", requestId: "request_1" }],
      [INPUT_VALIDATORS["provider.cancelTest"], { requestId: "request_1" }],
      [INPUT_VALIDATORS["provider.setDefault"], { providerId: "provider_1" }],
      [INPUT_VALIDATORS["provider.remove"], { providerId: "provider_1", confirmed: true }],
      [INPUT_VALIDATORS["provider.replaceKey"], { providerId: "provider_1", apiKey: "secret", persistKey: true, sessionOnlyConfirmed: false }],
      [INPUT_VALIDATORS["provider.clearKey"], { providerId: "provider_1", confirmed: true }],
      [INPUT_VALIDATORS["assistant.preview"], { relativePath: "src/main.ts", prompt: "수정해줘" }],
      [INPUT_VALIDATORS["assistant.start"], { previewToken: "preview_1", requestId: "request_1" }],
      [INPUT_VALIDATORS["assistant.cancel"], { requestId: "request_1" }],
    ] as const

    // When: every payload crosses its capability validator.
    const results = cases.map(([validator, input]) => validator(input))

    // Then: every payload returns a normalized success envelope.
    expect(results.every(({ ok }) => ok)).toBe(true)
    expect(validateProviderSave(cases[14][1])).toEqual({
      ok: true,
      value: {
        name: "로컬",
        type: "openai-compatible",
        baseUrl: "http://localhost:11434/v1",
        model: "model",
        persistKey: false,
        sessionOnlyConfirmed: true,
      },
    })
  })

  it("rejects malformed payloads without leaking internals", () => {
    // Given: malformed, over-bound, and unsafe boundary values.
    const hostPath = "/Users/private/secret.txt"
    const cases = [
      INPUT_VALIDATORS["wiki.list"]({ bookId: "book", extra: true }),
      INPUT_VALIDATORS["wiki.list"]({ bookId: 1 }),
      validateProviderSave({ name: "x", type: "other", baseUrl: "https://safe.example", model: "m", persistKey: true, sessionOnlyConfirmed: false }),
      validateTerminalResize({ sessionId: "session", cols: 19, rows: 201 }),
      validateProviderSave({ name: "x", type: "openai-compatible", baseUrl: "file:///tmp/key", model: "m", persistKey: true, sessionOnlyConfirmed: false }),
      INPUT_VALIDATORS["file.read"]({ relativePath: hostPath }),
      INPUT_VALIDATORS["file.read"]({ relativePath: "bad\0path" }),
      validateAssistantPreview({ relativePath: "a", prompt: "x".repeat(16_001) }),
    ]

    // When: failures and an unknown host error are serialized.
    const serialized = JSON.stringify([
      ...cases,
      toPublicFailure(new Error(`secret sk-live ${hostPath}`)),
      toPublicFailure(new IpcContractError("INVALID_INPUT", `secret ${hostPath}`)),
    ])

    // Then: malformed inputs are INVALID_INPUT and diagnostics stay main-only.
    expect(cases.every((result) => !result.ok && result.error.code === "INVALID_INPUT")).toBe(true)
    expect(serialized).not.toContain("stack")
    expect(serialized).not.toContain("sk-live")
    expect(serialized).not.toContain(hostPath)
  })

  it("maps traversal and provider retryability exactly", () => {
    // Given: a syntactically relative traversal and provider failure classes.
    const traversal = INPUT_VALIDATORS["file.read"]({ relativePath: "../secret" })

    // When: provider failures are normalized.
    const retryable = providerFailure("timeout")
    const terminal = providerFailure("protocol")

    // Then: permission and retry rules follow the authoritative mapping.
    expect(traversal).toEqual({
      ok: false,
      error: {
        code: "PERMISSION_DENIED",
        message: "허용되지 않은 작업입니다.",
        retryable: false,
      },
    })
    expect(retryable.ok ? false : retryable.error.retryable).toBe(true)
    expect(terminal.ok ? true : terminal.error.retryable).toBe(false)
  })

  it("filters owned events, orders chunks, and unsubscribes idempotently", () => {
    // Given: one owned monotonic event subscription.
    const received: number[] = []
    let removals = 0
    const subscription = createOwnedEventSubscription(
      "request_1",
      "monotonic",
      (event) => {
        if (event.sequence !== undefined) received.push(event.sequence)
      },
      () => {
        removals += 1
      },
    )

    // When: foreign, duplicate, ordered, and post-unsubscribe events arrive.
    subscription.dispatch({ ownerId: "request_2", sequence: 0 })
    subscription.dispatch({ ownerId: "request_1", sequence: 1 })
    subscription.dispatch({ ownerId: "request_1", sequence: 1 })
    subscription.dispatch({ ownerId: "request_1", sequence: 2 })
    subscription.unsubscribe()
    subscription.unsubscribe()
    subscription.dispatch({ ownerId: "request_1", sequence: 3 })

    // Then: only owned monotonic events are delivered and removal happens once.
    expect(received).toEqual([1, 2])
    expect(removals).toBe(1)
  })

  it("delivers terminal events exactly once", () => {
    // Given: one owned exactly-once terminal subscription.
    let deliveries = 0
    const subscription = createOwnedEventSubscription(
      "session_1",
      "once",
      () => {
        deliveries += 1
      },
      () => undefined,
    )

    // When: the terminal event is emitted twice.
    subscription.dispatch({ ownerId: "session_1" })
    subscription.dispatch({ ownerId: "session_1" })

    // Then: exactly one terminal event is delivered.
    expect(deliveries).toBe(1)
  })
})
