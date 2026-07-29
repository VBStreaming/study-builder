import { failure, type IpcResult } from "./errors.js"

type UnknownRecord = Readonly<Record<string, unknown>>

export type TerminalDataEvent = {
  readonly sessionId: string
  readonly chunk: string
}

export type TerminalExitEvent = {
  readonly sessionId: string
  readonly exitCode: number | null
  readonly signal: number | null
  readonly summary: string
}

export type AssistantChunkEvent = {
  readonly requestId: string
  readonly sequence: number
  readonly text: string
}

export type AssistantProposal = {
  readonly relativePath: string
  readonly baseRevision: number
  readonly replacement: string
}

export type AssistantEndEvent = {
  readonly requestId: string
  readonly outcome: "completed" | "cancelled" | "failed"
  readonly proposal?: AssistantProposal
}

export type WorkspaceChangeEvent = {
  readonly kind: "created" | "changed" | "renamed" | "removed" | "unknown"
  readonly relativePath: string
  readonly previousRelativePath?: string
  readonly revision?: number
}

export type WorkspaceDidChangeEvent = {
  readonly watchId: string
  readonly sequence: number
  readonly changes: readonly WorkspaceChangeEvent[]
}

export type OwnedEventSubscription<T> = {
  readonly dispatch: (event: T) => void
  readonly unsubscribe: () => void
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/
const DRIVE_PATH_PATTERN = /^[A-Za-z]:[\\/]/

function success<T>(value: T): IpcResult<T> {
  return { ok: true, value }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function exactRecord(
  value: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
): IpcResult<UnknownRecord> {
  if (!isRecord(value)) {
    return failure("INVALID_INPUT")
  }
  const keys = Object.keys(value)
  if (
    required.some((key) => !Object.hasOwn(value, key)) ||
    keys.some((key) => !required.includes(key) && !optional.includes(key))
  ) {
    return failure("INVALID_INPUT")
  }
  return success(value)
}

function identifier(value: unknown): IpcResult<string> {
  return typeof value === "string" && ID_PATTERN.test(value)
    ? success(value)
    : failure("INVALID_INPUT")
}

function boundedBytes(value: unknown, maxBytes: number): IpcResult<string> {
  return typeof value === "string" &&
    Buffer.byteLength(value, "utf8") <= maxBytes
    ? success(value)
    : failure("INVALID_INPUT")
}

function nullableInteger(value: unknown): IpcResult<number | null> {
  return value === null ||
    (typeof value === "number" && Number.isSafeInteger(value))
    ? success(value)
    : failure("INVALID_INPUT")
}

function revision(value: unknown): IpcResult<number> {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value >= 0
    ? success(value)
    : failure("INVALID_INPUT")
}

function relativePath(value: unknown): IpcResult<string> {
  if (
    typeof value !== "string" ||
    value.length < 1 ||
    value.length > 1_024 ||
    value.includes("\0") ||
    value.startsWith("/") ||
    value.startsWith("\\\\") ||
    DRIVE_PATH_PATTERN.test(value)
  ) {
    return failure("INVALID_INPUT")
  }
  return value.split(/[\\/]/u).includes("..")
    ? failure("PERMISSION_DENIED")
    : success(value)
}

export function validateTerminalDataEvent(
  value: unknown,
): IpcResult<TerminalDataEvent> {
  const record = exactRecord(value, ["sessionId", "chunk"])
  if (!record.ok) return record
  const sessionId = identifier(record.value["sessionId"])
  const chunk = boundedBytes(record.value["chunk"], 64 * 1_024)
  if (!sessionId.ok || !chunk.ok) return failure("INVALID_INPUT")
  return success({ sessionId: sessionId.value, chunk: chunk.value })
}

export function validateTerminalExitEvent(
  value: unknown,
): IpcResult<TerminalExitEvent> {
  const record = exactRecord(value, [
    "sessionId",
    "exitCode",
    "signal",
    "summary",
  ])
  if (!record.ok) return record
  const sessionId = identifier(record.value["sessionId"])
  const exitCode = nullableInteger(record.value["exitCode"])
  const signal = nullableInteger(record.value["signal"])
  const summary = boundedBytes(record.value["summary"], 64 * 1_024)
  if (!sessionId.ok || !exitCode.ok || !signal.ok || !summary.ok) {
    return failure("INVALID_INPUT")
  }
  return success({
    sessionId: sessionId.value,
    exitCode: exitCode.value,
    signal: signal.value,
    summary: summary.value,
  })
}

export function validateAssistantChunkEvent(
  value: unknown,
): IpcResult<AssistantChunkEvent> {
  const record = exactRecord(value, ["requestId", "sequence", "text"])
  if (!record.ok) return record
  const requestId = identifier(record.value["requestId"])
  const sequence = revision(record.value["sequence"])
  const text = boundedBytes(record.value["text"], 64 * 1_024)
  if (!requestId.ok || !sequence.ok || !text.ok) {
    return failure("INVALID_INPUT")
  }
  return success({
    requestId: requestId.value,
    sequence: sequence.value,
    text: text.value,
  })
}

function validateAssistantProposal(
  value: unknown,
): IpcResult<AssistantProposal> {
  const record = exactRecord(value, [
    "relativePath",
    "baseRevision",
    "replacement",
  ])
  if (!record.ok) return record
  const path = relativePath(record.value["relativePath"])
  const baseRevision = revision(record.value["baseRevision"])
  const replacement = boundedBytes(
    record.value["replacement"],
    2 * 1_024 * 1_024,
  )
  if (!path.ok) return path
  if (!baseRevision.ok || !replacement.ok) return failure("INVALID_INPUT")
  return success({
    relativePath: path.value,
    baseRevision: baseRevision.value,
    replacement: replacement.value,
  })
}

export function validateAssistantEndEvent(
  value: unknown,
): IpcResult<AssistantEndEvent> {
  const record = exactRecord(
    value,
    ["requestId", "outcome"],
    ["proposal"],
  )
  if (!record.ok) return record
  const requestId = identifier(record.value["requestId"])
  const outcome = record.value["outcome"]
  if (
    !requestId.ok ||
    (outcome !== "completed" &&
      outcome !== "cancelled" &&
      outcome !== "failed")
  ) {
    return failure("INVALID_INPUT")
  }
  if (!Object.hasOwn(record.value, "proposal")) {
    return success({ requestId: requestId.value, outcome })
  }
  const proposal = validateAssistantProposal(record.value["proposal"])
  if (!proposal.ok) return proposal
  return success({ requestId: requestId.value, outcome, proposal: proposal.value })
}

function validateWorkspaceChange(
  value: unknown,
): IpcResult<WorkspaceChangeEvent> {
  const record = exactRecord(
    value,
    ["kind", "relativePath"],
    ["previousRelativePath", "revision"],
  )
  if (!record.ok) return record
  const kind = record.value["kind"]
  if (
    kind !== "created"
    && kind !== "changed"
    && kind !== "renamed"
    && kind !== "removed"
    && kind !== "unknown"
  ) {
    return failure("INVALID_INPUT")
  }
  const path = relativePath(record.value["relativePath"])
  if (!path.ok) return path
  const previous = Object.hasOwn(record.value, "previousRelativePath")
    ? relativePath(record.value["previousRelativePath"])
    : success(undefined)
  const currentRevision = Object.hasOwn(record.value, "revision")
    ? revision(record.value["revision"])
    : success(undefined)
  if (!previous.ok || !currentRevision.ok) return failure("INVALID_INPUT")
  return success({
    kind,
    relativePath: path.value,
    ...(previous.value === undefined
      ? {}
      : { previousRelativePath: previous.value }),
    ...(currentRevision.value === undefined
      ? {}
      : { revision: currentRevision.value }),
  })
}

export function validateWorkspaceDidChangeEvent(
  value: unknown,
): IpcResult<WorkspaceDidChangeEvent> {
  const record = exactRecord(value, ["watchId", "sequence", "changes"])
  if (!record.ok) return record
  const watchId = identifier(record.value["watchId"])
  const sequence = revision(record.value["sequence"])
  if (
    !watchId.ok
    || !sequence.ok
    || !Array.isArray(record.value["changes"])
    || record.value["changes"].length > 256
  ) {
    return failure("INVALID_INPUT")
  }
  const changes: WorkspaceChangeEvent[] = []
  for (const item of record.value["changes"]) {
    const parsed = validateWorkspaceChange(item)
    if (!parsed.ok) return parsed
    changes.push(parsed.value)
  }
  return success({
    watchId: watchId.value,
    sequence: sequence.value,
    changes,
  })
}

export function createOwnedEventSubscription<T>(
  ownerId: string,
  ownerOf: (event: T) => string,
  mode: "all" | "monotonic" | "once",
  listener: (event: T) => void,
  remove: () => void,
  sequenceOf?: (event: T) => number,
): OwnedEventSubscription<T> {
  let active = true
  let delivered = false
  let lastSequence = -1
  return {
    dispatch(event): void {
      if (!active || ownerOf(event) !== ownerId || (mode === "once" && delivered)) {
        return
      }
      if (mode === "monotonic") {
        const sequence = sequenceOf?.(event)
        if (sequence === undefined || sequence <= lastSequence) return
        lastSequence = sequence
      }
      delivered = true
      listener(event)
    },
    unsubscribe(): void {
      if (!active) return
      active = false
      remove()
    },
  }
}

export const EVENT_VALIDATORS = {
  "terminal.onData": validateTerminalDataEvent,
  "terminal.onExit": validateTerminalExitEvent,
  "assistant.onChunk": validateAssistantChunkEvent,
  "assistant.onEnd": validateAssistantEndEvent,
  "workspace.onDidChange": validateWorkspaceDidChangeEvent,
} as const
