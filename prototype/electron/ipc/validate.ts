import { failure, type IpcResult } from "./errors.js"

type Result<T> = IpcResult<T>
type UnknownRecord = Readonly<Record<string, unknown>>
type JsonValue =
  | null
  | boolean
  | number
  | string
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue }
type AppStatePatch = {
  readonly screen?: JsonValue
  readonly book?: JsonValue
  readonly page?: JsonValue
  readonly mode?: JsonValue
  readonly step?: JsonValue
  readonly workspace?: JsonValue
  readonly file?: JsonValue
  readonly run?: JsonValue
  readonly layout?: JsonValue
}
type WikiBlock = {
  readonly id: string
  readonly type: string
  readonly content: JsonValue
}

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/
const DRIVE_PATH_PATTERN = /^[A-Za-z]:[\\/]/

function success<T>(value: T): Result<T> {
  return { ok: true, value }
}

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function exactRecord(
  value: unknown,
  required: readonly string[],
  optional: readonly string[] = [],
): Result<UnknownRecord> {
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

function boundedString(
  value: unknown,
  minLength: number,
  maxLength: number,
): Result<string> {
  if (
    typeof value !== "string" ||
    value.length < minLength ||
    value.length > maxLength
  ) {
    return failure("INVALID_INPUT")
  }
  return success(value)
}

function boundedBytes(
  value: unknown,
  minBytes: number,
  maxBytes: number,
): Result<string> {
  if (
    typeof value !== "string" ||
    Buffer.byteLength(value, "utf8") < minBytes ||
    Buffer.byteLength(value, "utf8") > maxBytes
  ) {
    return failure("INVALID_INPUT")
  }
  return success(value)
}

function identifier(value: unknown): Result<string> {
  if (typeof value !== "string" || !ID_PATTERN.test(value)) {
    return failure("INVALID_INPUT")
  }
  return success(value)
}

function revision(value: unknown): Result<number> {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value < 0
  ) {
    return failure("INVALID_INPUT")
  }
  return success(value)
}

function booleanValue(value: unknown): Result<boolean> {
  return typeof value === "boolean"
    ? success(value)
    : failure("INVALID_INPUT")
}

function confirmed(value: unknown): Result<true> {
  return value === true ? success(true) : failure("INVALID_INPUT")
}

function relativePath(value: unknown, allowRoot: boolean): Result<string> {
  const path = boundedString(value, allowRoot ? 0 : 1, 1_024)
  if (!path.ok) return path
  if (
    path.value.includes("\0") ||
    path.value.startsWith("/") ||
    path.value.startsWith("\\\\") ||
    DRIVE_PATH_PATTERN.test(path.value)
  ) {
    return failure("INVALID_INPUT")
  }
  if (path.value.split(/[\\/]/u).includes("..")) {
    return failure("PERMISSION_DENIED")
  }
  return path
}

function terminalDimensions(
  colsValue: unknown,
  rowsValue: unknown,
): Result<{ readonly cols: number; readonly rows: number }> {
  if (
    typeof colsValue !== "number" ||
    !Number.isInteger(colsValue) ||
    colsValue < 20 ||
    colsValue > 400 ||
    typeof rowsValue !== "number" ||
    !Number.isInteger(rowsValue) ||
    rowsValue < 5 ||
    rowsValue > 200
  ) {
    return failure("INVALID_INPUT")
  }
  return success({ cols: colsValue, rows: rowsValue })
}

function jsonValue(value: unknown): Result<JsonValue> {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return success(value)
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? success(value) : failure("INVALID_INPUT")
  }
  if (Array.isArray(value)) {
    const output: JsonValue[] = []
    for (const item of value) {
      const parsed = jsonValue(item)
      if (!parsed.ok) return parsed
      output.push(parsed.value)
    }
    return success(output)
  }
  if (!isRecord(value)) return failure("INVALID_INPUT")
  const record = exactRecord(value, Object.keys(value))
  if (!record.ok) return record
  const output: Record<string, JsonValue> = {}
  for (const [key, item] of Object.entries(record.value)) {
    const parsed = jsonValue(item)
    if (!parsed.ok) return parsed
    output[key] = parsed.value
  }
  return success(output)
}

function wikiBlocks(value: unknown): Result<readonly WikiBlock[]> {
  if (!Array.isArray(value) || value.length > 500) {
    return failure("INVALID_INPUT")
  }
  const blocks: WikiBlock[] = []
  for (const item of value) {
    const record = exactRecord(item, ["id", "type", "content"])
    if (!record.ok) return record
    const id = identifier(record.value["id"])
    const type = boundedString(record.value["type"], 1, 80)
    const content = jsonValue(record.value["content"])
    if (!id.ok || !type.ok || !content.ok) return failure("INVALID_INPUT")
    blocks.push({ id: id.value, type: type.value, content: content.value })
  }
  if (Buffer.byteLength(JSON.stringify(blocks), "utf8") > 1_024 * 1_024) {
    return failure("INVALID_INPUT")
  }
  return success(blocks)
}

function providerUrl(value: unknown): Result<string> {
  const bounded = boundedString(value, 1, 2_048)
  if (!bounded.ok) return bounded
  try {
    const parsed = new URL(bounded.value)
    const loopback =
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "[::1]"
    if (
      parsed.username !== "" ||
      parsed.password !== "" ||
      parsed.search !== "" ||
      parsed.hash !== "" ||
      (parsed.protocol !== "https:" &&
        !(parsed.protocol === "http:" && loopback))
    ) {
      return failure("INVALID_INPUT")
    }
    return success(parsed.toString())
  } catch (error) {
    if (error instanceof TypeError) return failure("INVALID_INPUT")
    throw error
  }
}

export function validateExternalOpen(
  value: unknown,
): Result<{ readonly url: string }> {
  const record = exactRecord(value, ["url"])
  if (!record.ok) return record
  const bounded = boundedString(record.value["url"], 1, 2_048)
  if (!bounded.ok) return bounded
  try {
    const parsed = new URL(bounded.value)
    if (
      parsed.protocol !== "https:" ||
      parsed.username !== "" ||
      parsed.password !== ""
    ) {
      return failure("INVALID_INPUT")
    }
    return success({ url: parsed.toString() })
  } catch (error) {
    if (error instanceof TypeError) return failure("INVALID_INPUT")
    throw error
  }
}

export function validateAppStateUpdate(
  value: unknown,
): Result<{
  readonly expectedRevision: number
  readonly patch: AppStatePatch
}> {
  const record = exactRecord(value, ["expectedRevision", "patch"])
  if (!record.ok) return record
  const expectedRevision = revision(record.value["expectedRevision"])
  const patchRecord = exactRecord(
    record.value["patch"],
    [],
    ["screen", "book", "page", "mode", "step", "workspace", "file", "run", "layout"],
  )
  if (!expectedRevision.ok || !patchRecord.ok) return failure("INVALID_INPUT")
  const patch: Record<string, JsonValue> = {}
  for (const [key, item] of Object.entries(patchRecord.value)) {
    const parsed = jsonValue(item)
    if (!parsed.ok) return parsed
    patch[key] = parsed.value
  }
  return success({ expectedRevision: expectedRevision.value, patch })
}

export function validateWikiList(
  value: unknown,
): Result<{ readonly bookId: string }> {
  const record = exactRecord(value, ["bookId"])
  if (!record.ok) return record
  const bookId = identifier(record.value["bookId"])
  return bookId.ok ? success({ bookId: bookId.value }) : bookId
}

export function validateWikiGet(
  value: unknown,
): Result<{ readonly documentId: string }> {
  const record = exactRecord(value, ["documentId"])
  if (!record.ok) return record
  const documentId = identifier(record.value["documentId"])
  return documentId.ok ? success({ documentId: documentId.value }) : documentId
}

export function validateWikiCreate(
  value: unknown,
): Result<{
  readonly bookId: string
  readonly title: string
  readonly blocks: readonly WikiBlock[]
}> {
  const record = exactRecord(value, ["bookId", "title", "blocks"])
  if (!record.ok) return record
  const bookId = identifier(record.value["bookId"])
  const title = boundedString(record.value["title"], 1, 200)
  const blocks = wikiBlocks(record.value["blocks"])
  if (!bookId.ok || !title.ok || !blocks.ok) return failure("INVALID_INPUT")
  return success({ bookId: bookId.value, title: title.value, blocks: blocks.value })
}

export function validateWikiUpdate(
  value: unknown,
): Result<{
  readonly documentId: string
  readonly expectedRevision: number
  readonly title: string
  readonly blocks: readonly WikiBlock[]
}> {
  const record = exactRecord(value, [
    "documentId",
    "expectedRevision",
    "title",
    "blocks",
  ])
  if (!record.ok) return record
  const documentId = identifier(record.value["documentId"])
  const expectedRevision = revision(record.value["expectedRevision"])
  const title = boundedString(record.value["title"], 1, 200)
  const blocks = wikiBlocks(record.value["blocks"])
  if (!documentId.ok || !expectedRevision.ok || !title.ok || !blocks.ok) {
    return failure("INVALID_INPUT")
  }
  return success({
    documentId: documentId.value,
    expectedRevision: expectedRevision.value,
    title: title.value,
    blocks: blocks.value,
  })
}

export function validateWikiRemove(
  value: unknown,
): Result<{
  readonly documentId: string
  readonly expectedRevision: number
  readonly confirmed: true
}> {
  const record = exactRecord(value, [
    "documentId",
    "expectedRevision",
    "confirmed",
  ])
  if (!record.ok) return record
  const documentId = identifier(record.value["documentId"])
  const expectedRevision = revision(record.value["expectedRevision"])
  const confirmation = confirmed(record.value["confirmed"])
  if (!documentId.ok || !expectedRevision.ok || !confirmation.ok) {
    return failure("INVALID_INPUT")
  }
  return success({
    documentId: documentId.value,
    expectedRevision: expectedRevision.value,
    confirmed: true,
  })
}

export function validateWikiPracticeNote(
  value: unknown,
): Result<{
  readonly documentId: string
  readonly expectedRevision: number
  readonly anchorId: string
  readonly note: string
  readonly runSummary: string
}> {
  const record = exactRecord(value, [
    "documentId",
    "expectedRevision",
    "anchorId",
    "note",
    "runSummary",
  ])
  if (!record.ok) return record
  const documentId = identifier(record.value["documentId"])
  const expectedRevision = revision(record.value["expectedRevision"])
  const anchorId = identifier(record.value["anchorId"])
  const note = boundedBytes(record.value["note"], 0, 64 * 1_024)
  const runSummary = boundedBytes(record.value["runSummary"], 0, 64 * 1_024)
  if (
    !documentId.ok ||
    !expectedRevision.ok ||
    !anchorId.ok ||
    !note.ok ||
    !runSummary.ok
  ) {
    return failure("INVALID_INPUT")
  }
  return success({
    documentId: documentId.value,
    expectedRevision: expectedRevision.value,
    anchorId: anchorId.value,
    note: note.value,
    runSummary: runSummary.value,
  })
}

export function validateWorkspaceTree(
  value: unknown,
): Result<{ readonly relativePath: string; readonly maxDepth: 20 }> {
  const record = exactRecord(value, ["relativePath", "maxDepth"])
  if (!record.ok) return record
  const path = relativePath(record.value["relativePath"], true)
  if (!path.ok) return path
  if (record.value["maxDepth"] !== 20) return failure("INVALID_INPUT")
  return success({ relativePath: path.value, maxDepth: 20 })
}

export function validateFileRead(
  value: unknown,
): Result<{ readonly relativePath: string }> {
  const record = exactRecord(value, ["relativePath"])
  if (!record.ok) return record
  const path = relativePath(record.value["relativePath"], false)
  return path.ok ? success({ relativePath: path.value }) : path
}

export function validateFileCreate(
  value: unknown,
): Result<{ readonly relativePath: string; readonly content?: string }> {
  const record = exactRecord(value, ["relativePath"], ["content"])
  if (!record.ok) return record
  const path = relativePath(record.value["relativePath"], false)
  const content = Object.hasOwn(record.value, "content")
    ? boundedBytes(record.value["content"], 0, 2 * 1_024 * 1_024)
    : success(undefined)
  if (!path.ok) return path
  if (!content.ok) return content
  return content.value === undefined
    ? success({ relativePath: path.value })
    : success({ relativePath: path.value, content: content.value })
}

export function validateFileWrite(
  value: unknown,
): Result<{
  readonly relativePath: string
  readonly content: string
  readonly expectedRevision: number
  readonly confirmed: true
}> {
  const record = exactRecord(value, [
    "relativePath",
    "content",
    "expectedRevision",
    "confirmed",
  ])
  if (!record.ok) return record
  const path = relativePath(record.value["relativePath"], false)
  const content = boundedBytes(record.value["content"], 0, 2 * 1_024 * 1_024)
  const expectedRevision = revision(record.value["expectedRevision"])
  const confirmation = confirmed(record.value["confirmed"])
  if (!path.ok) return path
  if (!content.ok || !expectedRevision.ok || !confirmation.ok) {
    return failure("INVALID_INPUT")
  }
  return success({
    relativePath: path.value,
    content: content.value,
    expectedRevision: expectedRevision.value,
    confirmed: true,
  })
}

export function validateWorkspaceCreateDirectory(
  value: unknown,
): Result<{ readonly relativePath: string }> {
  return validateFileRead(value)
}

export function validateWorkspaceRename(
  value: unknown,
): Result<{
  readonly fromRelativePath: string
  readonly toRelativePath: string
  readonly expectedRevision: number
}> {
  const record = exactRecord(value, [
    "fromRelativePath",
    "toRelativePath",
    "expectedRevision",
  ])
  if (!record.ok) return record
  const fromRelativePath = relativePath(record.value["fromRelativePath"], false)
  const toRelativePath = relativePath(record.value["toRelativePath"], false)
  const expectedRevision = revision(record.value["expectedRevision"])
  if (!fromRelativePath.ok) return fromRelativePath
  if (!toRelativePath.ok) return toRelativePath
  if (!expectedRevision.ok) return expectedRevision
  return success({
    fromRelativePath: fromRelativePath.value,
    toRelativePath: toRelativePath.value,
    expectedRevision: expectedRevision.value,
  })
}

export function validateWorkspaceTrash(
  value: unknown,
): Result<{
  readonly relativePath: string
  readonly expectedRevision: number
  readonly confirmed: true
}> {
  const record = exactRecord(value, [
    "relativePath",
    "expectedRevision",
    "confirmed",
  ])
  if (!record.ok) return record
  const path = relativePath(record.value["relativePath"], false)
  const expectedRevision = revision(record.value["expectedRevision"])
  const confirmation = confirmed(record.value["confirmed"])
  if (!path.ok) return path
  if (!expectedRevision.ok || !confirmation.ok) return failure("INVALID_INPUT")
  return success({
    relativePath: path.value,
    expectedRevision: expectedRevision.value,
    confirmed: true,
  })
}

export function validateWorkspaceInitializeTemplate(
  value: unknown,
): Result<{ readonly templateId: "spring-boot-rest"; readonly confirmed: true }> {
  const record = exactRecord(value, ["templateId", "confirmed"])
  if (!record.ok) return record
  if (record.value["templateId"] !== "spring-boot-rest") return failure("INVALID_INPUT")
  const confirmation = confirmed(record.value["confirmed"])
  if (!confirmation.ok) return failure("INVALID_INPUT")
  return success({ templateId: "spring-boot-rest", confirmed: true })
}

export function validateWorkspaceUnwatch(
  value: unknown,
): Result<{ readonly watchId: string }> {
  const record = exactRecord(value, ["watchId"])
  if (!record.ok) return record
  const watchId = identifier(record.value["watchId"])
  return watchId.ok ? success({ watchId: watchId.value }) : watchId
}

export function validateTerminalApprove(
  value: unknown,
): Result<{
  readonly commandId: string
  readonly display: string
  readonly executable: string
  readonly args: readonly string[]
}> {
  const record = exactRecord(value, [
    "commandId",
    "display",
    "executable",
    "args",
  ])
  if (!record.ok) return record
  const commandId = identifier(record.value["commandId"])
  const display = boundedString(record.value["display"], 1, 1_024)
  const executable = boundedString(record.value["executable"], 1, 1_024)
  if (
    !commandId.ok ||
    !display.ok ||
    !executable.ok ||
    !Array.isArray(record.value["args"]) ||
    record.value["args"].length > 32
  ) {
    return failure("INVALID_INPUT")
  }
  const args: string[] = []
  for (const item of record.value["args"]) {
    const arg = boundedString(item, 0, 1_024)
    if (!arg.ok) return arg
    args.push(arg.value)
  }
  return success({
    commandId: commandId.value,
    display: display.value,
    executable: executable.value,
    args,
  })
}

export function validateTerminalStart(
  value: unknown,
): Result<{ readonly approvalToken: string; readonly cols: number; readonly rows: number }> {
  const record = exactRecord(value, ["approvalToken", "cols", "rows"])
  if (!record.ok) return record
  const approvalToken = identifier(record.value["approvalToken"])
  const dimensions = terminalDimensions(record.value["cols"], record.value["rows"])
  if (!approvalToken.ok || !dimensions.ok) return failure("INVALID_INPUT")
  return success({ approvalToken: approvalToken.value, ...dimensions.value })
}

export function validateTerminalInput(
  value: unknown,
): Result<{ readonly sessionId: string; readonly data: string }> {
  const record = exactRecord(value, ["sessionId", "data"])
  if (!record.ok) return record
  const sessionId = identifier(record.value["sessionId"])
  const data = boundedBytes(record.value["data"], 1, 64 * 1_024)
  if (!sessionId.ok || !data.ok) return failure("INVALID_INPUT")
  return success({ sessionId: sessionId.value, data: data.value })
}

export function validateTerminalResize(
  value: unknown,
): Result<{ readonly sessionId: string; readonly cols: number; readonly rows: number }> {
  const record = exactRecord(value, ["sessionId", "cols", "rows"])
  if (!record.ok) return record
  const sessionId = identifier(record.value["sessionId"])
  const dimensions = terminalDimensions(record.value["cols"], record.value["rows"])
  if (!sessionId.ok || !dimensions.ok) return failure("INVALID_INPUT")
  return success({ sessionId: sessionId.value, ...dimensions.value })
}

function validateOwnedId(
  value: unknown,
  key: "sessionId" | "providerId" | "requestId",
): Result<string> {
  const record = exactRecord(value, [key])
  if (!record.ok) return record
  return identifier(record.value[key])
}

export function validateTerminalCancel(
  value: unknown,
): Result<{ readonly sessionId: string }> {
  const sessionId = validateOwnedId(value, "sessionId")
  return sessionId.ok ? success({ sessionId: sessionId.value }) : sessionId
}

export function validateProviderSave(
  value: unknown,
): Result<{
  readonly id?: string
  readonly name: string
  readonly type: "openai" | "gemini" | "openai-compatible" | "codex"
  readonly baseUrl: string
  readonly model: string
  readonly reasoningEffort: "default" | "low" | "medium" | "high"
  readonly apiKey?: string
  readonly persistKey: boolean
  readonly sessionOnlyConfirmed: boolean
}> {
  const record = exactRecord(
    value,
    ["name", "type", "baseUrl", "model", "reasoningEffort", "persistKey", "sessionOnlyConfirmed"],
    ["id", "apiKey"],
  )
  if (!record.ok) return record
  const type = record.value["type"]
  if (
    type !== "openai"
    && type !== "gemini"
    && type !== "openai-compatible"
    && type !== "codex"
  ) {
    return failure("INVALID_INPUT")
  }
  const id = Object.hasOwn(record.value, "id")
    ? identifier(record.value["id"])
    : success(undefined)
  const name = boundedString(record.value["name"], 1, 80)
  const baseUrl = type === "openai-compatible"
    ? providerUrl(record.value["baseUrl"])
    : boundedString(record.value["baseUrl"], 0, 2_048)
  const model = boundedString(record.value["model"], type === "codex" ? 0 : 1, 200)
  const reasoningEffort = record.value["reasoningEffort"]
  const apiKey = Object.hasOwn(record.value, "apiKey")
    ? boundedString(record.value["apiKey"], 1, 8_192)
    : success(undefined)
  const persistKey = booleanValue(record.value["persistKey"])
  const sessionOnlyConfirmed = booleanValue(record.value["sessionOnlyConfirmed"])
  if (
    !id.ok
    || !name.ok
    || !baseUrl.ok
    || !model.ok
    || (reasoningEffort !== "default" && reasoningEffort !== "low" && reasoningEffort !== "medium" && reasoningEffort !== "high")
    || !apiKey.ok
    || !persistKey.ok
    || !sessionOnlyConfirmed.ok
    || (type === "codex" && apiKey.value !== undefined)
  ) {
    return failure("INVALID_INPUT")
  }
  const common = {
    name: name.value,
    type,
    baseUrl: baseUrl.value,
    model: model.value,
    reasoningEffort,
    persistKey: persistKey.value,
    sessionOnlyConfirmed: sessionOnlyConfirmed.value,
  } as const
  if (id.value !== undefined && apiKey.value !== undefined) {
    return success({ ...common, id: id.value, apiKey: apiKey.value })
  }
  if (id.value !== undefined) return success({ ...common, id: id.value })
  if (apiKey.value !== undefined) return success({ ...common, apiKey: apiKey.value })
  return success(common)
}

export function validateProviderTest(
  value: unknown,
): Result<{ readonly providerId: string; readonly requestId: string }> {
  const record = exactRecord(value, ["providerId", "requestId"])
  if (!record.ok) return record
  const providerId = identifier(record.value["providerId"])
  const requestId = identifier(record.value["requestId"])
  if (!providerId.ok || !requestId.ok) return failure("INVALID_INPUT")
  return success({ providerId: providerId.value, requestId: requestId.value })
}

export function validateProviderListModels(
  value: unknown,
): Result<{ readonly providerId: string }> {
  const providerId = validateOwnedId(value, "providerId")
  return providerId.ok ? success({ providerId: providerId.value }) : providerId
}

export function validateProviderCancelTest(
  value: unknown,
): Result<{ readonly requestId: string }> {
  const requestId = validateOwnedId(value, "requestId")
  return requestId.ok ? success({ requestId: requestId.value }) : requestId
}

export function validateProviderSetDefault(
  value: unknown,
): Result<{ readonly providerId: string }> {
  const providerId = validateOwnedId(value, "providerId")
  return providerId.ok ? success({ providerId: providerId.value }) : providerId
}

export function validateProviderRemove(
  value: unknown,
): Result<{ readonly providerId: string; readonly confirmed: true }> {
  const record = exactRecord(value, ["providerId", "confirmed"])
  if (!record.ok) return record
  const providerId = identifier(record.value["providerId"])
  const confirmation = confirmed(record.value["confirmed"])
  if (!providerId.ok || !confirmation.ok) return failure("INVALID_INPUT")
  return success({ providerId: providerId.value, confirmed: true })
}

export function validateProviderReplaceKey(
  value: unknown,
): Result<{
  readonly providerId: string
  readonly apiKey: string
  readonly persistKey: boolean
  readonly sessionOnlyConfirmed: boolean
}> {
  const record = exactRecord(value, [
    "providerId",
    "apiKey",
    "persistKey",
    "sessionOnlyConfirmed",
  ])
  if (!record.ok) return record
  const providerId = identifier(record.value["providerId"])
  const apiKey = boundedString(record.value["apiKey"], 1, 8_192)
  const persistKey = booleanValue(record.value["persistKey"])
  const sessionOnlyConfirmed = booleanValue(record.value["sessionOnlyConfirmed"])
  if (!providerId.ok || !apiKey.ok || !persistKey.ok || !sessionOnlyConfirmed.ok) {
    return failure("INVALID_INPUT")
  }
  return success({
    providerId: providerId.value,
    apiKey: apiKey.value,
    persistKey: persistKey.value,
    sessionOnlyConfirmed: sessionOnlyConfirmed.value,
  })
}

export function validateProviderAuthStatus(
  value: unknown,
): Result<{ readonly providerId: string }> {
  return validateProviderSetDefault(value)
}

export function validateProviderLogin(
  value: unknown,
): Result<{ readonly providerId: string; readonly confirmed: true }> {
  return validateProviderRemove(value)
}

export function validateProviderClearKey(
  value: unknown,
): Result<{ readonly providerId: string; readonly confirmed: true }> {
  return validateProviderRemove(value)
}

export function validateAssistantPreview(
  value: unknown,
): Result<{ readonly relativePath: string; readonly prompt: string }> {
  const record = exactRecord(value, ["relativePath", "prompt"])
  if (!record.ok) return record
  const path = relativePath(record.value["relativePath"], false)
  const prompt = boundedString(record.value["prompt"], 0, 16_000)
  if (!path.ok) return path
  if (!prompt.ok) return prompt
  return success({ relativePath: path.value, prompt: prompt.value })
}

export function validateAssistantWikiPreview(
  value: unknown,
): Result<{
  readonly documentId: string
  readonly blockId: string
  readonly selectedText: string
  readonly question: string
}> {
  const record = exactRecord(value, ["documentId", "blockId", "selectedText", "question"])
  if (!record.ok) return record
  const documentId = identifier(record.value["documentId"])
  const blockId = identifier(record.value["blockId"])
  const selectedText = boundedString(record.value["selectedText"], 1, 8_192)
  const question = boundedString(record.value["question"], 1, 8_192)
  if (!documentId.ok || !blockId.ok || !selectedText.ok || !question.ok) {
    return failure("INVALID_INPUT")
  }
  return success({
    documentId: documentId.value,
    blockId: blockId.value,
    selectedText: selectedText.value,
    question: question.value,
  })
}

export function validateAssistantStart(
  value: unknown,
): Result<{ readonly previewToken: string; readonly requestId: string }> {
  const record = exactRecord(value, ["previewToken", "requestId"])
  if (!record.ok) return record
  const previewToken = identifier(record.value["previewToken"])
  const requestId = identifier(record.value["requestId"])
  if (!previewToken.ok || !requestId.ok) return failure("INVALID_INPUT")
  return success({ previewToken: previewToken.value, requestId: requestId.value })
}

export function validateAssistantCancel(
  value: unknown,
): Result<{ readonly requestId: string }> {
  const requestId = validateOwnedId(value, "requestId")
  return requestId.ok ? success({ requestId: requestId.value }) : requestId
}

export const INPUT_VALIDATORS = {
  "navigation.openExternal": validateExternalOpen,
  "appState.update": validateAppStateUpdate,
  "wiki.list": validateWikiList,
  "wiki.get": validateWikiGet,
  "wiki.create": validateWikiCreate,
  "wiki.update": validateWikiUpdate,
  "wiki.remove": validateWikiRemove,
  "wiki.savePracticeNote": validateWikiPracticeNote,
  "workspace.tree": validateWorkspaceTree,
  "file.read": validateFileRead,
  "file.create": validateFileCreate,
  "file.write": validateFileWrite,
  "workspace.createDirectory": validateWorkspaceCreateDirectory,
  "workspace.rename": validateWorkspaceRename,
  "workspace.trash": validateWorkspaceTrash,
  "workspace.unwatch": validateWorkspaceUnwatch,
  "workspace.initializeTemplate": validateWorkspaceInitializeTemplate,
  "terminal.approve": validateTerminalApprove,
  "terminal.start": validateTerminalStart,
  "terminal.input": validateTerminalInput,
  "terminal.resize": validateTerminalResize,
  "terminal.cancel": validateTerminalCancel,
  "provider.save": validateProviderSave,
  "provider.listModels": validateProviderListModels,
  "provider.test": validateProviderTest,
  "provider.cancelTest": validateProviderCancelTest,
  "provider.setDefault": validateProviderSetDefault,
  "provider.remove": validateProviderRemove,
  "provider.replaceKey": validateProviderReplaceKey,
  "provider.clearKey": validateProviderClearKey,
  "provider.authStatus": validateProviderAuthStatus,
  "provider.login": validateProviderLogin,
  "assistant.preview": validateAssistantPreview,
  "assistant.previewWiki": validateAssistantWikiPreview,
  "assistant.start": validateAssistantStart,
  "assistant.cancel": validateAssistantCancel,
} as const
