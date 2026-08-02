import { createRequire } from "node:module"
import { existsSync } from "node:fs"
import { fileURLToPath } from "node:url"
import {
  IpcContractError,
  providerFailure,
  toPublicFailure,
} from "../../electron/ipc/errors.js"
import {
  INPUT_VALIDATORS,
  validateAssistantPreview,
  validateAssistantWikiPreview,
  validateProviderSave,
  validateTerminalResize,
} from "../../electron/ipc/validate.js"
import {
  createOwnedEventSubscription,
  EVENT_VALIDATORS,
} from "../../electron/ipc/event-validate.js"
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
type PolicyTuple = readonly [
  member: string,
  prerequisite: string,
  failures: readonly string[],
  cancellation: string,
]

const Contracts: ContractModule = createRequire(import.meta.url)(
  "../../electron/ipc/contracts.cts",
)

const EXPECTED_ROWS = [
  ["navigation.openExternal", "sb:navigation:open-external", ["url"], ["opened"]],
  ["appState.get", "sb:app-state:get", [], ["revision", "state"]],
  ["appState.update", "sb:app-state:update", ["expectedRevision", "patch"], ["revision", "state"]],
  ["wiki.list", "sb:wiki:list", ["bookId"], ["documents"]],
  ["wiki.get", "sb:wiki:get", ["documentId"], ["revision", "document"]],
  ["wiki.create", "sb:wiki:create", ["bookId", "title", "blocks"], ["revision", "document"]],
  ["wiki.update", "sb:wiki:update", ["documentId", "expectedRevision", "title", "blocks"], ["revision", "document"]],
  ["wiki.remove", "sb:wiki:remove", ["documentId", "expectedRevision", "confirmed"], ["documentId"]],
  ["wiki.savePracticeNote", "sb:wiki:save-practice-note", ["documentId", "expectedRevision", "anchorId", "note", "runSummary"], ["revision", "document"]],
  ["workspace.pick", "sb:workspace:pick", [], ["grant|null"]],
  ["workspace.restore", "sb:workspace:restore", [], ["grant|null"]],
  ["workspace.tree", "sb:workspace:tree", ["relativePath", "maxDepth"], ["entries"]],
  ["file.read", "sb:file:read", ["relativePath"], ["relativePath", "content", "revision"]],
  ["file.create", "sb:file:create", ["relativePath", "content?"], ["relativePath", "revision"]],
  ["file.write", "sb:file:write", ["relativePath", "content", "expectedRevision", "confirmed"], ["relativePath", "revision"]],
  ["workspace.createDirectory", "sb:workspace:create-directory", ["relativePath"], ["relativePath", "revision"]],
  ["workspace.rename", "sb:workspace:rename", ["fromRelativePath", "toRelativePath", "expectedRevision"], ["fromRelativePath", "relativePath", "revision"]],
  ["workspace.trash", "sb:workspace:trash", ["relativePath", "expectedRevision", "confirmed"], ["relativePath", "trashed"]],
  ["workspace.watch", "sb:workspace:watch", [], ["watchId"]],
  ["workspace.unwatch", "sb:workspace:unwatch", ["watchId"], ["watchId", "stopped"]],
  ["workspace.initializeTemplate", "sb:workspace:initialize-template", ["templateId", "confirmed"], ["templateId", "templateVersion", "createdFiles", "archiveSha256"]],
  ["environment.inspect", "sb:environment:inspect", [], ["ready", "items", "workspacePath", "template"]],
  ["workspace.onDidChange", "sb:workspace:did-change", ["watchId", "sequence", "changes"], ["unsubscribe"]],
  ["terminal.approve", "sb:terminal:approve", ["commandId", "display", "executable", "args"], ["approvalToken", "expiresAt"]],
  ["terminal.start", "sb:terminal:start", ["approvalToken", "cols", "rows"], ["sessionId"]],
  ["terminal.input", "sb:terminal:input", ["sessionId", "data"], ["sessionId", "accepted"]],
  ["terminal.resize", "sb:terminal:resize", ["sessionId", "cols", "rows"], ["sessionId"]],
  ["terminal.cancel", "sb:terminal:cancel", ["sessionId"], ["sessionId", "stopped"]],
  ["terminal.onData", "sb:terminal:data", ["sessionId", "chunk"], ["unsubscribe"]],
  ["terminal.onExit", "sb:terminal:exit", ["sessionId", "exitCode", "signal", "summary"], ["unsubscribe"]],
  ["provider.list", "sb:provider:list", [], ["providers"]],
  ["provider.listModels", "sb:provider:list-models", ["providerId"], ["models"]],
  ["provider.save", "sb:provider:save", ["id?", "name", "type", "baseUrl", "model", "reasoningEffort", "apiKey?", "persistKey", "sessionOnlyConfirmed"], ["provider"]],
  ["provider.test", "sb:provider:test", ["providerId", "requestId"], ["requestId", "latencyMs", "model"]],
  ["provider.cancelTest", "sb:provider:cancel-test", ["requestId"], ["requestId", "cancelled"]],
  ["provider.setDefault", "sb:provider:set-default", ["providerId"], ["provider"]],
  ["provider.remove", "sb:provider:remove", ["providerId", "confirmed"], ["providerId"]],
  ["provider.replaceKey", "sb:provider:replace-key", ["providerId", "apiKey", "persistKey", "sessionOnlyConfirmed"], ["provider"]],
  ["provider.clearKey", "sb:provider:clear-key", ["providerId", "confirmed"], ["provider"]],
  ["provider.authStatus", "sb:provider:auth-status", ["providerId"], ["installed", "loggedIn", "executablePath", "version", "detail"]],
  ["provider.login", "sb:provider:login", ["providerId", "confirmed"], ["started"]],
  ["assistant.preview", "sb:assistant:preview", ["relativePath", "prompt"], ["previewToken", "expiresAt", "manifest", "byteCount"]],
  ["assistant.previewWiki", "sb:assistant:preview-wiki", ["documentId", "blockId", "selectedText", "question"], ["previewToken", "expiresAt", "manifest", "byteCount"]],
  ["assistant.start", "sb:assistant:start", ["previewToken", "requestId"], ["requestId"]],
  ["assistant.cancel", "sb:assistant:cancel", ["requestId"], ["requestId", "cancelled"]],
  ["assistant.onChunk", "sb:assistant:chunk", ["requestId", "sequence", "text"], ["unsubscribe"]],
  ["assistant.onEnd", "sb:assistant:end", ["requestId", "outcome", "proposal?"], ["unsubscribe"]],
] as const

const EXPECTED_POLICIES = [
  ["navigation.openExternal", "explicit course link click and HTTPS URL", ["INVALID_INPUT", "UNAVAILABLE"], "none"],
  ["appState.get", "app ready", ["IO_ERROR", "UNAVAILABLE"], "none"],
  ["appState.update", "loaded revision", ["INVALID_INPUT", "CONFLICT", "IO_ERROR"], "none"],
  ["wiki.list", "app ready", ["INVALID_INPUT", "NOT_FOUND", "IO_ERROR"], "none"],
  ["wiki.get", "document exists", ["INVALID_INPUT", "NOT_FOUND", "IO_ERROR"], "none"],
  ["wiki.create", "selected book exists", ["INVALID_INPUT", "NOT_FOUND", "IO_ERROR"], "none"],
  ["wiki.update", "loaded document revision", ["INVALID_INPUT", "NOT_FOUND", "CONFLICT", "IO_ERROR"], "none"],
  ["wiki.remove", "loaded document and explicit delete confirmation", ["INVALID_INPUT", "NOT_FOUND", "CONFLICT", "IO_ERROR"], "none"],
  ["wiki.savePracticeNote", "Save-to-Wiki preview confirmed", ["INVALID_INPUT", "NOT_FOUND", "CONFLICT", "IO_ERROR"], "none"],
  ["workspace.pick", "no dirty-buffer/process/stream transition", ["IO_ERROR"], "dialog cancel returns null"],
  ["workspace.restore", "previously approved canonical workspace still exists", [], "missing or invalid recent workspace returns null"],
  ["workspace.tree", "canonical workspace grant", ["INVALID_INPUT", "PERMISSION_DENIED", "NOT_FOUND", "IO_ERROR"], "none"],
  ["file.read", "canonical workspace grant", ["INVALID_INPUT", "PERMISSION_DENIED", "NOT_FOUND", "IO_ERROR"], "none"],
  ["file.create", "canonical workspace grant, existing canonical parent, and absent destination", ["INVALID_INPUT", "PERMISSION_DENIED", "NOT_FOUND", "CONFLICT", "IO_ERROR"], "none"],
  ["file.write", "canonical workspace path, current revision, payload cap, and explicit Save confirmation", ["INVALID_INPUT", "PERMISSION_DENIED", "NOT_FOUND", "CONFLICT", "IO_ERROR"], "none"],
  ["workspace.createDirectory", "canonical workspace grant, existing canonical parent, and absent destination", ["INVALID_INPUT", "PERMISSION_DENIED", "NOT_FOUND", "CONFLICT", "IO_ERROR"], "none"],
  ["workspace.rename", "canonical paths, current source revision, and absent destination", ["INVALID_INPUT", "PERMISSION_DENIED", "NOT_FOUND", "CONFLICT", "IO_ERROR"], "none"],
  ["workspace.trash", "canonical source, current revision, and explicit trash confirmation", ["INVALID_INPUT", "PERMISSION_DENIED", "NOT_FOUND", "CONFLICT", "IO_ERROR"], "none"],
  ["workspace.watch", "canonical workspace grant and no active owned watcher", ["PERMISSION_DENIED", "CONFLICT", "IO_ERROR", "UNAVAILABLE"], "none"],
  ["workspace.unwatch", "owned watcher or already stopped", ["INVALID_INPUT"], "idempotent"],
  ["workspace.initializeTemplate", "canonical empty workspace and explicit confirmation", ["INVALID_INPUT", "PERMISSION_DENIED", "CONFLICT", "IO_ERROR"], "none"],
  ["environment.inspect", "app ready", ["IO_ERROR", "PROCESS_ERROR", "UNAVAILABLE"], "bounded per-command timeout"],
  ["workspace.onDidChange", "owned watch ID and monotonic sequence", [], "synchronous idempotent listener unsubscribe; watcher remains active"],
  ["terminal.approve", "selected workspace, no active PTY, CommandApproval confirmed", ["INVALID_INPUT", "PERMISSION_DENIED", "CONFLICT"], "none"],
  ["terminal.start", "matching unexpired one-use approval", ["INVALID_INPUT", "PERMISSION_DENIED", "CONFLICT", "PROCESS_ERROR"], "none"],
  ["terminal.input", "owned interactive terminal session", ["INVALID_INPUT", "PERMISSION_DENIED", "PROCESS_ERROR"], "none"],
  ["terminal.resize", "active owned session", ["INVALID_INPUT", "NOT_FOUND", "PROCESS_ERROR"], "none"],
  ["terminal.cancel", "owned session or already ended", ["INVALID_INPUT", "PROCESS_ERROR"], "idempotent"],
  ["terminal.onData", "owned session ID", [], "synchronous idempotent unsubscribe; no replay"],
  ["terminal.onExit", "owned session ID", [], "exactly once; synchronous idempotent unsubscribe"],
  ["provider.list", "app ready", ["IO_ERROR", "UNAVAILABLE"], "none"],
  ["provider.listModels", "saved provider with usable authentication", ["INVALID_INPUT", "NOT_FOUND", "PROVIDER_ERROR", "UNAVAILABLE"], "15 second timeout"],
  ["provider.save", "form confirmed and session-only confirmation when needed", ["INVALID_INPUT", "CONFLICT", "IO_ERROR", "UNAVAILABLE"], "none"],
  ["provider.test", "saved provider with usable key", ["INVALID_INPUT", "NOT_FOUND", "PROVIDER_ERROR", "UNAVAILABLE"], "15 second timeout"],
  ["provider.cancelTest", "owned in-flight test or already ended", ["INVALID_INPUT"], "idempotent"],
  ["provider.setDefault", "saved provider", ["INVALID_INPUT", "NOT_FOUND", "IO_ERROR"], "none"],
  ["provider.remove", "delete confirmation and replacement default when needed", ["INVALID_INPUT", "NOT_FOUND", "CONFLICT", "IO_ERROR"], "none"],
  ["provider.replaceKey", "replace-key confirmation", ["INVALID_INPUT", "NOT_FOUND", "IO_ERROR", "UNAVAILABLE"], "none"],
  ["provider.clearKey", "clear-key confirmation", ["INVALID_INPUT", "NOT_FOUND", "IO_ERROR"], "none"],
  ["provider.authStatus", "saved Codex provider", ["INVALID_INPUT", "NOT_FOUND", "UNAVAILABLE"], "10 second timeout"],
  ["provider.login", "saved Codex provider and explicit confirmation", ["INVALID_INPUT", "NOT_FOUND", "CONFLICT", "UNAVAILABLE"], "app shutdown terminates the owned login process"],
  ["assistant.preview", "supported text file and latest bounded run state", ["INVALID_INPUT", "PERMISSION_DENIED", "NOT_FOUND", "UNAVAILABLE"], "none"],
  ["assistant.previewWiki", "selected text still exists in the stored wiki block", ["INVALID_INPUT", "CONFLICT", "NOT_FOUND", "UNAVAILABLE"], "none"],
  ["assistant.start", "unchanged context, provider/key, context confirmation", ["INVALID_INPUT", "PERMISSION_DENIED", "CONFLICT", "PROVIDER_ERROR", "UNAVAILABLE"], "none"],
  ["assistant.cancel", "owned request or already ended", ["INVALID_INPUT"], "idempotent"],
  ["assistant.onChunk", "owned request and monotonic sequence", [], "synchronous idempotent unsubscribe; late and duplicate ignored"],
  ["assistant.onEnd", "owned request", [], "exactly once; synchronous idempotent unsubscribe"],
] as const

describe("IPC contracts", () => {
  it("defines executable event payload validators", () => {
    // Given: five event channels cross from main into the isolated preload.
    const validatorPath = fileURLToPath(
      new URL("../../electron/ipc/event-validate.ts", import.meta.url),
    )

    // When: the event boundary artifact is inspected.
    const exists = existsSync(validatorPath)

    // Then: event payloads have an executable validation boundary.
    expect(exists).toBe(true)
  })

  it("defines exactly every public method and event", () => {
    // Given: the authoritative preload table.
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
    expect(new Set(channels).size).toBe(47)
    expect(Contracts.IPC_CONTRACTS.filter(({ kind }) => kind === "invoke")).toHaveLength(42)
    expect(Contracts.IPC_CONTRACTS.filter(({ kind }) => kind === "event")).toHaveLength(5)
  })

  it("records every bound, prerequisite, failure, and cancellation contract", () => {
    // Given: the exact policy tuple for every authoritative row.
    const policies = Contracts.IPC_CONTRACTS.map(
      ({ member, prerequisite, failures, cancellation }): PolicyTuple => [
        member,
        prerequisite,
        failures,
        cancellation,
      ],
    )

    // When: executable metadata is projected to policy fields.
    const policyCount = policies.length

    // Then: every policy and shared bound is pinned exactly.
    expect(policyCount).toBe(47)
    expect(policies).toEqual(EXPECTED_POLICIES)
    expect(Contracts.ERROR_CODES).toEqual([
      "INVALID_INPUT",
      "PERMISSION_DENIED",
      "NOT_FOUND",
      "CONFLICT",
      "CANCELLED",
      "IO_ERROR",
      "PROCESS_ERROR",
      "PROVIDER_ERROR",
      "UNAVAILABLE",
    ])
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
      terminalInputBytes: 65_536,
      eventChunkBytes: 65_536,
      proposalBytes: 2_097_152,
    })
  })

  it("fails policy equality for a mutation or row removal", () => {
    // Given: the exact serialized policy table.
    const expected = JSON.stringify(EXPECTED_POLICIES)
    const policies = Contracts.IPC_CONTRACTS.map(
      ({ member, prerequisite, failures, cancellation }): PolicyTuple => [
        member,
        prerequisite,
        failures,
        cancellation,
      ],
    )

    // When: every row is removed or each policy field is independently changed.
    const mutations = policies.flatMap((row, index) => {
      const changedPrerequisite = policies.map((candidate, candidateIndex) =>
        candidateIndex === index
          ? [candidate[0], `${candidate[1]} changed`, candidate[2], candidate[3]]
          : candidate,
      )
      const changedFailures = policies.map((candidate, candidateIndex) =>
        candidateIndex === index
          ? [
              candidate[0],
              candidate[1],
              candidate[2].length === 0 ? ["INVALID_INPUT"] : candidate[2].slice(1),
              candidate[3],
            ]
          : candidate,
      )
      const changedCancellation = policies.map((candidate, candidateIndex) =>
        candidateIndex === index
          ? [candidate[0], candidate[1], candidate[2], `${candidate[3]} changed`]
          : candidate,
      )
      return [
        policies.filter((_, candidateIndex) => candidateIndex !== index),
        changedPrerequisite,
        changedFailures,
        changedCancellation,
      ]
    })

    // Then: every mutation is an observable contract failure.
    expect(mutations).toHaveLength(47 * 4)
    expect(mutations.every((mutation) => JSON.stringify(mutation) !== expected)).toBe(true)
  })

  it("accepts valid capability payloads", () => {
    // Given: one valid payload for every capability that accepts input.
    const block = { id: "block_1", type: "paragraph", content: "본문" }
    const cases = [
      [INPUT_VALIDATORS["navigation.openExternal"], { url: "https://docs.spring.io/" }],
      [INPUT_VALIDATORS["appState.update"], { expectedRevision: 0, patch: { screen: "home" } }],
      [INPUT_VALIDATORS["wiki.list"], { bookId: "book_1" }],
      [INPUT_VALIDATORS["wiki.get"], { documentId: "doc_1" }],
      [INPUT_VALIDATORS["wiki.create"], { bookId: "book_1", title: "제목", blocks: [block] }],
      [INPUT_VALIDATORS["wiki.update"], { documentId: "doc_1", expectedRevision: 1, title: "제목", blocks: [block] }],
      [INPUT_VALIDATORS["wiki.remove"], { documentId: "doc_1", expectedRevision: 1, confirmed: true }],
      [INPUT_VALIDATORS["wiki.savePracticeNote"], { documentId: "doc_1", expectedRevision: 1, anchorId: "block_1", note: "노트", runSummary: "통과" }],
      [INPUT_VALIDATORS["workspace.tree"], { relativePath: "", maxDepth: 20 }],
      [INPUT_VALIDATORS["file.read"], { relativePath: "src/main.ts" }],
      [INPUT_VALIDATORS["file.create"], { relativePath: "src/new.ts" }],
      [INPUT_VALIDATORS["file.write"], { relativePath: "src/main.ts", content: "text", expectedRevision: 1, confirmed: true }],
      [INPUT_VALIDATORS["workspace.createDirectory"], { relativePath: "notes" }],
      [INPUT_VALIDATORS["workspace.rename"], { fromRelativePath: "src/main.ts", toRelativePath: "src/index.ts", expectedRevision: 1 }],
      [INPUT_VALIDATORS["workspace.trash"], { relativePath: "src/index.ts", expectedRevision: 1, confirmed: true }],
      [INPUT_VALIDATORS["workspace.unwatch"], { watchId: "watch_1" }],
      [INPUT_VALIDATORS["workspace.initializeTemplate"], { templateId: "spring-boot-rest", confirmed: true }],
      [INPUT_VALIDATORS["terminal.approve"], { commandId: "cmd_1", display: "npm test", executable: "npm", args: ["test"] }],
      [INPUT_VALIDATORS["terminal.start"], { approvalToken: "approval_1", cols: 80, rows: 24 }],
      [INPUT_VALIDATORS["terminal.resize"], { sessionId: "session_1", cols: 400, rows: 200 }],
      [INPUT_VALIDATORS["terminal.cancel"], { sessionId: "session_1" }],
      [INPUT_VALIDATORS["provider.save"], { name: "로컬", type: "openai-compatible", baseUrl: "http://localhost:11434/v1", model: "model", reasoningEffort: "default", persistKey: false, sessionOnlyConfirmed: true }],
      [INPUT_VALIDATORS["provider.listModels"], { providerId: "provider_1" }],
      [INPUT_VALIDATORS["provider.test"], { providerId: "provider_1", requestId: "request_1" }],
      [INPUT_VALIDATORS["provider.cancelTest"], { requestId: "request_1" }],
      [INPUT_VALIDATORS["provider.setDefault"], { providerId: "provider_1" }],
      [INPUT_VALIDATORS["provider.remove"], { providerId: "provider_1", confirmed: true }],
      [INPUT_VALIDATORS["provider.replaceKey"], { providerId: "provider_1", apiKey: "secret", persistKey: true, sessionOnlyConfirmed: false }],
      [INPUT_VALIDATORS["provider.clearKey"], { providerId: "provider_1", confirmed: true }],
      [INPUT_VALIDATORS["provider.authStatus"], { providerId: "provider_1" }],
      [INPUT_VALIDATORS["provider.login"], { providerId: "provider_1", confirmed: true }],
      [INPUT_VALIDATORS["assistant.preview"], { relativePath: "src/main.ts", prompt: "수정해줘" }],
      [INPUT_VALIDATORS["assistant.previewWiki"], { documentId: "doc_1", blockId: "block_1", selectedText: "기준금리", question: "왜?" }],
      [INPUT_VALIDATORS["assistant.start"], { previewToken: "preview_1", requestId: "request_1" }],
      [INPUT_VALIDATORS["assistant.cancel"], { requestId: "request_1" }],
    ] as const

    // When: every payload crosses its capability validator.
    const results = cases.map(([validator, input]) => validator(input))

    // Then: every payload returns a normalized success envelope.
    expect(results.every(({ ok }) => ok)).toBe(true)
    expect(validateProviderSave({
      name: "로컬",
      type: "openai-compatible",
      baseUrl: "http://localhost:11434/v1",
      model: "model",
      reasoningEffort: "default",
      persistKey: false,
      sessionOnlyConfirmed: true,
    })).toEqual({
      ok: true,
      value: {
        name: "로컬",
        type: "openai-compatible",
        baseUrl: "http://localhost:11434/v1",
        model: "model",
        reasoningEffort: "default",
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
      validateProviderSave({ name: "x", type: "other", baseUrl: "https://safe.example", model: "m", reasoningEffort: "default", persistKey: true, sessionOnlyConfirmed: false }),
      validateTerminalResize({ sessionId: "session", cols: 19, rows: 201 }),
      validateProviderSave({ name: "x", type: "openai-compatible", baseUrl: "file:///tmp/key", model: "m", reasoningEffort: "default", persistKey: true, sessionOnlyConfirmed: false }),
      INPUT_VALIDATORS["file.read"]({ relativePath: hostPath }),
      INPUT_VALIDATORS["file.read"]({ relativePath: "bad\0path" }),
      validateAssistantPreview({ relativePath: "a", prompt: "x".repeat(16_001) }),
      validateAssistantWikiPreview({ documentId: "economics", blockId: "block", selectedText: "", question: "왜?" }),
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

  it("rejects provider URLs with a query or fragment", () => {
    // Given: otherwise valid provider inputs with URL query and fragment data.
    const base = {
      name: "Provider",
      type: "openai-compatible",
      model: "model",
      reasoningEffort: "default",
      persistKey: false,
      sessionOnlyConfirmed: true,
    } as const

    // When: both URLs cross the provider boundary.
    const results = [
      validateProviderSave({
        ...base,
        baseUrl: "https://api.example.com/v1?key=value",
      }),
      validateProviderSave({
        ...base,
        baseUrl: "https://api.example.com/v1#models",
      }),
    ]

    // Then: query and fragment URLs are invalid input.
    expect(results.every((result) =>
      !result.ok && result.error.code === "INVALID_INPUT"
    )).toBe(true)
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

  it("validates every fixed event payload and bound", () => {
    // Given: one valid payload for each fixed event channel.
    const cases = [
      [
        EVENT_VALIDATORS["workspace.onDidChange"],
        {
          watchId: "watch_1",
          sequence: 0,
          changes: [
            {
              kind: "changed",
              relativePath: "src/main.ts",
              revision: 1,
            },
          ],
        },
      ],
      [
        EVENT_VALIDATORS["terminal.onData"],
        { sessionId: "session_1", chunk: "가".repeat(21_845) },
      ],
      [
        EVENT_VALIDATORS["terminal.onExit"],
        {
          sessionId: "session_1",
          exitCode: 0,
          signal: null,
          summary: "통과",
        },
      ],
      [
        EVENT_VALIDATORS["assistant.onChunk"],
        { requestId: "request_1", sequence: 0, text: "응답" },
      ],
      [
        EVENT_VALIDATORS["assistant.onEnd"],
        {
          requestId: "request_1",
          outcome: "completed",
          proposal: {
            relativePath: "src/main.ts",
            baseRevision: 0,
            replacement: "text",
          },
        },
      ],
    ] as const

    // When: each event crosses its fixed-channel parser.
    const results = cases.map(([validator, input]) => validator(input))

    // Then: all five payloads preserve their declared fields.
    expect(results.every(({ ok }) => ok)).toBe(true)
    expect(results.map((result) => result.ok ? Object.keys(result.value) : [])).toEqual([
      ["watchId", "sequence", "changes"],
      ["sessionId", "chunk"],
      ["sessionId", "exitCode", "signal", "summary"],
      ["requestId", "sequence", "text"],
      ["requestId", "outcome", "proposal"],
    ])
  })

  it("rejects malformed fixed events at the preload boundary", () => {
    // Given: unknown fields, invalid owners, bounds, enums, and proposals.
    const invalid = [
      EVENT_VALIDATORS["terminal.onData"]({
        sessionId: "session_1",
        chunk: "",
        extra: true,
      }),
      EVENT_VALIDATORS["terminal.onData"]({
        sessionId: "../session",
        chunk: "",
      }),
      EVENT_VALIDATORS["terminal.onData"]({
        sessionId: "session_1",
        chunk: "x".repeat(64 * 1_024 + 1),
      }),
      EVENT_VALIDATORS["terminal.onExit"]({
        sessionId: "session_1",
        exitCode: "0",
        signal: null,
        summary: "",
      }),
      EVENT_VALIDATORS["terminal.onExit"]({
        sessionId: "session_1",
        exitCode: 0,
        signal: null,
        summary: "",
        extra: true,
      }),
      EVENT_VALIDATORS["terminal.onExit"]({
        sessionId: "session_1",
        exitCode: 0,
        signal: null,
        summary: "x".repeat(64 * 1_024 + 1),
      }),
      EVENT_VALIDATORS["assistant.onChunk"]({
        requestId: "request_1",
        sequence: -1,
        text: "",
      }),
      EVENT_VALIDATORS["assistant.onChunk"]({
        requestId: "../request",
        sequence: 0,
        text: "",
      }),
      EVENT_VALIDATORS["assistant.onChunk"]({
        requestId: "request_1",
        sequence: 0,
        text: "",
        extra: true,
      }),
      EVENT_VALIDATORS["assistant.onChunk"]({
        requestId: "request_1",
        sequence: 0,
        text: "x".repeat(64 * 1_024 + 1),
      }),
      EVENT_VALIDATORS["assistant.onEnd"]({
        requestId: "request_1",
        outcome: "unknown",
      }),
      EVENT_VALIDATORS["assistant.onEnd"]({
        requestId: "../request",
        outcome: "failed",
      }),
      EVENT_VALIDATORS["assistant.onEnd"]({
        requestId: "request_1",
        outcome: "failed",
        extra: true,
      }),
      EVENT_VALIDATORS["assistant.onEnd"]({
        requestId: "request_1",
        outcome: "completed",
        proposal: {
          relativePath: "/tmp/secret",
          baseRevision: 0,
          replacement: "",
        },
      }),
      EVENT_VALIDATORS["assistant.onEnd"]({
        requestId: "request_1",
        outcome: "completed",
        proposal: {
          relativePath: "src/main.ts",
          baseRevision: -1,
          replacement: "",
        },
      }),
      EVENT_VALIDATORS["assistant.onEnd"]({
        requestId: "request_1",
        outcome: "completed",
        proposal: {
          relativePath: "src/main.ts",
          baseRevision: 0,
          replacement: "",
          extra: true,
        },
      }),
      EVENT_VALIDATORS["assistant.onEnd"]({
        requestId: "request_1",
        outcome: "completed",
        proposal: {
          relativePath: "src/main.ts",
          baseRevision: 0,
          replacement: "x".repeat(2 * 1_024 * 1_024 + 1),
        },
      }),
    ]

    // When: malformed event results are serialized.
    const serialized = JSON.stringify(invalid)

    // Then: every event is rejected without payload data leaking into errors.
    expect(invalid.every((result) => !result.ok && result.error.code === "INVALID_INPUT")).toBe(true)
    expect(serialized).not.toContain("/tmp/secret")
    expect(EVENT_VALIDATORS["assistant.onEnd"]({
      requestId: "request_1",
      outcome: "completed",
      proposal: {
        relativePath: "../secret",
        baseRevision: 0,
        replacement: "",
      },
    })).toEqual({
      ok: false,
      error: {
        code: "PERMISSION_DENIED",
        message: "허용되지 않은 작업입니다.",
        retryable: false,
      },
    })
  })

  it("filters owned events, orders chunks, and unsubscribes idempotently", () => {
    // Given: one owned monotonic event subscription.
    const received: number[] = []
    let removals = 0
    const subscription = createOwnedEventSubscription(
      "request_1",
      (event: { readonly requestId: string; readonly sequence: number }) =>
        event.requestId,
      "monotonic",
      (event) => {
        received.push(event.sequence)
      },
      () => {
        removals += 1
      },
      (event) => event.sequence,
    )

    // When: foreign, duplicate, ordered, and post-unsubscribe events arrive.
    subscription.dispatch({ requestId: "request_2", sequence: 0 })
    subscription.dispatch({ requestId: "request_1", sequence: 1 })
    subscription.dispatch({ requestId: "request_1", sequence: 1 })
    subscription.dispatch({ requestId: "request_1", sequence: 2 })
    subscription.unsubscribe()
    subscription.unsubscribe()
    subscription.dispatch({ requestId: "request_1", sequence: 3 })

    // Then: only owned monotonic events are delivered and removal happens once.
    expect(received).toEqual([1, 2])
    expect(removals).toBe(1)
  })

  it("delivers terminal events exactly once", () => {
    // Given: one owned exactly-once terminal subscription.
    let deliveries = 0
    const subscription = createOwnedEventSubscription(
      "session_1",
      (event: { readonly sessionId: string }) => event.sessionId,
      "once",
      () => {
        deliveries += 1
      },
      () => undefined,
    )

    // When: the terminal event is emitted twice.
    subscription.dispatch({ sessionId: "session_1" })
    subscription.dispatch({ sessionId: "session_1" })

    // Then: exactly one terminal event is delivered.
    expect(deliveries).toBe(1)
  })
})
