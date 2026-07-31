import { failure, type IpcResult } from "../ipc/errors.js"

const MAX_CONTEXT_BYTES = 128 * 1_024
const MAX_TERMINAL_BYTES = 64 * 1_024
const MAX_RELATED_FILES = 8
const MAX_RELATED_FILE_BYTES = 16 * 1_024
const MAX_HISTORY_MESSAGES = 8
const MAX_HISTORY_MESSAGE_BYTES = 4 * 1_024

type FileReadResult = IpcResult<{
  readonly relativePath: string
  readonly content: string
  readonly revision: number
}>

export type ContextFileReader = (
  input: { readonly relativePath: string },
) => Promise<FileReadResult>

type ConversationMessage = {
  readonly role: "user" | "assistant"
  readonly content: string
}

type ContextInput = {
  readonly question: string
  readonly page: string
  readonly step: string
  readonly terminalSummary: string
  readonly includeTerminal: boolean
  readonly relatedPaths: readonly string[]
  readonly history: readonly ConversationMessage[]
}

type ContextManifestFile = {
  readonly relativePath: string
  readonly byteCount: number
  readonly includedByteCount: number
  readonly revision: number
  readonly truncated: boolean
}

type ContextManifest = {
  readonly page: string
  readonly step: string
  readonly file: {
    readonly relativePath: string
    readonly byteCount: number
    readonly revision: number
  }
  readonly relatedFiles: readonly ContextManifestFile[]
  readonly history: {
    readonly messageCount: number
    readonly byteCount: number
  }
  readonly terminal: {
    readonly byteCount: number
    readonly truncated: boolean
    readonly included: boolean
  }
}

export type ApprovedContext = {
  readonly snapshot: string
  readonly relativePath: string
  readonly revision: number
  readonly preview: {
    readonly manifest: ContextManifest
    readonly byteCount: number
  }
}

type BuildContextOptions = {
  readonly readFile: ContextFileReader
  readonly relativePath: string
  readonly prompt: string
  readonly terminalSummary?: string
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function validRelativePath(value: unknown): value is string {
  return (
    typeof value === "string"
    && value.length > 0
    && value.length <= 1_024
    && !value.includes("\0")
    && !value.startsWith("/")
    && !value.startsWith("\\\\")
    && !/^[A-Za-z]:[\\/]/u.test(value)
    && !value.split(/[\\/]/u).includes("..")
  )
}

function boundedBytes(value: unknown, maximum: number): value is string {
  return typeof value === "string" && Buffer.byteLength(value, "utf8") <= maximum
}

function parseHistory(value: unknown): readonly ConversationMessage[] | null {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > MAX_HISTORY_MESSAGES) return null
  const messages: ConversationMessage[] = []
  for (const item of value) {
    if (
      !isRecord(item)
      || Object.keys(item).some((key) => !["role", "content"].includes(key))
      || (item["role"] !== "user" && item["role"] !== "assistant")
      || !boundedBytes(item["content"], MAX_HISTORY_MESSAGE_BYTES)
    ) {
      return null
    }
    messages.push({ role: item["role"], content: item["content"] })
  }
  return messages
}

function parseRelatedPaths(value: unknown): readonly string[] | null {
  if (value === undefined) return []
  if (!Array.isArray(value) || value.length > MAX_RELATED_FILES) return null
  const unique = new Set<string>()
  for (const item of value) {
    if (!validRelativePath(item)) return null
    unique.add(item)
  }
  return [...unique]
}

function parseContextInput(value: string): IpcResult<ContextInput> {
  try {
    const parsed: unknown = JSON.parse(value)
    if (!isRecord(parsed)) return failure("INVALID_INPUT")
    if (
      Object.keys(parsed).some((key) =>
        ![
          "question",
          "page",
          "step",
          "terminalSummary",
          "includeTerminal",
          "relatedPaths",
          "history",
        ].includes(key),
      )
      || !boundedBytes(parsed["question"], 8 * 1_024)
      || !boundedBytes(parsed["page"], 1_024)
      || !boundedBytes(parsed["step"], 1_024)
      || !boundedBytes(parsed["terminalSummary"], MAX_TERMINAL_BYTES)
      || (parsed["includeTerminal"] !== undefined
        && typeof parsed["includeTerminal"] !== "boolean")
    ) {
      return failure("INVALID_INPUT")
    }
    const relatedPaths = parseRelatedPaths(parsed["relatedPaths"])
    const history = parseHistory(parsed["history"])
    if (relatedPaths === null || history === null) return failure("INVALID_INPUT")
    return {
      ok: true,
      value: {
        question: parsed["question"],
        page: parsed["page"],
        step: parsed["step"],
        terminalSummary: parsed["terminalSummary"],
        includeTerminal: parsed["includeTerminal"] !== false,
        relatedPaths,
        history,
      },
    }
  } catch (error) {
    if (error instanceof SyntaxError) return failure("INVALID_INPUT")
    throw error
  }
}

function utf8Head(value: string, maximum: number): string {
  const bytes = Buffer.from(value)
  if (bytes.byteLength <= maximum) return value
  let end = maximum
  while (end > 0) {
    const byte = bytes[end]
    if (byte === undefined || (byte & 0b1100_0000) !== 0b1000_0000) break
    end -= 1
  }
  return `${bytes.subarray(0, end).toString("utf8")}\n…[관련 파일 일부 생략]`
}

function utf8Tail(value: string, maximum: number): string {
  const bytes = Buffer.from(value)
  if (bytes.byteLength <= maximum) return value
  let start = bytes.byteLength - maximum
  while (start < bytes.byteLength) {
    const byte = bytes[start]
    if (byte === undefined || (byte & 0b1100_0000) !== 0b1000_0000) break
    start += 1
  }
  return `…[이전 터미널 출력 생략]\n${bytes.subarray(start).toString("utf8")}`
}

const ASSISTANT_INSTRUCTIONS = [
  "당신은 Java와 Spring Boot를 학습하는 사용자를 돕는 코드 학습 도우미입니다.",
  "테스트 실패를 전제로 답하지 말고, 사용자의 실제 질문과 현재 코드 문맥을 먼저 해석하세요.",
  "현재 파일뿐 아니라 제공된 관련 파일의 역할과 호출 흐름을 함께 설명하세요.",
  "답변은 원인, 관련 코드 위치, 다음 확인 순서가 드러나도록 작성하세요.",
  "사용자가 수정안을 요청했거나 코드 수정이 명확히 필요한 경우에만 수정안을 제안하세요.",
  "파일을 바꾸는 완성된 수정안을 제공할 때만 <study-builder-proposal>{\"relativePath\":\"...\",\"baseRevision\":0,\"replacement\":\"...\"}</study-builder-proposal> 형식을 답변 끝에 추가하세요.",
  "승인 없이 명령 실행이나 파일 저장이 이루어진다고 표현하지 마세요.",
] as const

export async function buildApprovedContext(
  options: BuildContextOptions,
): Promise<IpcResult<ApprovedContext>> {
  const input = parseContextInput(options.prompt)
  if (!input.ok) return input

  const selected = await options.readFile({ relativePath: options.relativePath })
  if (!selected.ok) return selected
  const selectedBytes = Buffer.byteLength(selected.value.content, "utf8")

  const relatedFiles: Array<{
    readonly relativePath: string
    readonly revision: number
    readonly content: string
    readonly byteCount: number
    readonly includedByteCount: number
    readonly truncated: boolean
  }> = []
  for (const path of input.value.relatedPaths) {
    if (path === selected.value.relativePath) continue
    const file = await options.readFile({ relativePath: path })
    if (!file.ok) continue
    const byteCount = Buffer.byteLength(file.value.content, "utf8")
    const content = utf8Head(file.value.content, MAX_RELATED_FILE_BYTES)
    relatedFiles.push({
      relativePath: file.value.relativePath,
      revision: file.value.revision,
      content,
      byteCount,
      includedByteCount: Buffer.byteLength(content, "utf8"),
      truncated: byteCount > MAX_RELATED_FILE_BYTES,
    })
  }

  const rawTerminal = options.terminalSummary ?? input.value.terminalSummary
  if (Buffer.byteLength(rawTerminal, "utf8") > MAX_TERMINAL_BYTES) {
    return failure("INVALID_INPUT")
  }
  const terminalSummary = input.value.includeTerminal
    ? utf8Tail(rawTerminal, 32 * 1_024)
    : ""
  const terminalBytes = Buffer.byteLength(terminalSummary, "utf8")
  const historyBytes = Buffer.byteLength(JSON.stringify(input.value.history), "utf8")

  const snapshotFor = (files: typeof relatedFiles): string => JSON.stringify({
    instructions: ASSISTANT_INSTRUCTIONS,
    question: input.value.question,
    page: input.value.page,
    step: input.value.step,
    conversation: input.value.history,
    selectedFile: {
      relativePath: selected.value.relativePath,
      revision: selected.value.revision,
      content: selected.value.content,
    },
    relatedFiles: files.map((file) => ({
      relativePath: file.relativePath,
      revision: file.revision,
      content: file.content,
      truncated: file.truncated,
    })),
    terminalSummary,
  })

  let includedRelated = [...relatedFiles]
  let snapshot = snapshotFor(includedRelated)
  while (
    includedRelated.length > 0
    && Buffer.byteLength(snapshot, "utf8") > MAX_CONTEXT_BYTES
  ) {
    includedRelated = includedRelated.slice(0, -1)
    snapshot = snapshotFor(includedRelated)
  }

  const byteCount = Buffer.byteLength(snapshot, "utf8")
  if (byteCount > MAX_CONTEXT_BYTES) return failure("UNAVAILABLE")

  const manifest: ContextManifest = {
    page: input.value.page,
    step: input.value.step,
    file: {
      relativePath: selected.value.relativePath,
      byteCount: selectedBytes,
      revision: selected.value.revision,
    },
    relatedFiles: includedRelated.map((file) => ({
      relativePath: file.relativePath,
      byteCount: file.byteCount,
      includedByteCount: file.includedByteCount,
      revision: file.revision,
      truncated: file.truncated,
    })),
    history: {
      messageCount: input.value.history.length,
      byteCount: historyBytes,
    },
    terminal: {
      byteCount: terminalBytes,
      truncated:
        input.value.includeTerminal
        && Buffer.byteLength(rawTerminal, "utf8") > terminalBytes,
      included: input.value.includeTerminal && terminalBytes > 0,
    },
  }

  return {
    ok: true,
    value: {
      snapshot,
      relativePath: selected.value.relativePath,
      revision: selected.value.revision,
      preview: { manifest, byteCount },
    },
  }
}
