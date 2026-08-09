import type { FileSystemService } from "../workspace/filesystem-service.js"
import { failure, success, type Result } from "../../shared/result.js"
import type {
  AssistantContext,
  AssistantRequest,
  ConversationError,
} from "../../shared/assistant-contracts.js"

const MAX_FILES = 24
const MAX_FILE_BYTES = 12_000
const MAX_CONTEXT_BYTES = 120_000

function contextError(): ConversationError {
  return { code: "CONTEXT_ERROR", message: "프로젝트 문맥을 만들지 못했습니다.", retryable: true }
}

function trim(value: string, maxBytes: number): string {
  return value.length <= maxBytes ? value : `${value.slice(0, maxBytes)}\n…`
}

export async function buildAssistantContext(
  files: FileSystemService,
  request: AssistantRequest,
): Promise<Result<AssistantContext, ConversationError>> {
  const listed = await files.list()
  if (!listed.ok) return failure(contextError())
  const tree = listed.value.map((entry) => entry.relativePath)
  const candidates = listed.value
    .filter((entry) => entry.kind === "file")
    .sort((left, right) => {
      if (left.relativePath === request.selectedPath) return -1
      if (right.relativePath === request.selectedPath) return 1
      return left.relativePath.localeCompare(right.relativePath)
    })
  const included: { readonly relativePath: string; readonly content: string }[] = []
  let totalBytes = 0
  for (const candidate of candidates.slice(0, MAX_FILES)) {
    const read = await files.read(candidate.relativePath)
    if (!read.ok) continue
    const content = trim(read.value.content, MAX_FILE_BYTES)
    if (totalBytes + content.length > MAX_CONTEXT_BYTES) break
    included.push({ relativePath: read.value.relativePath, content })
    totalBytes += content.length
  }
  return success({
    tree,
    files: included,
    selectedText: request.selectedText === undefined ? null : trim(request.selectedText, MAX_FILE_BYTES),
    terminalOutput: trim(request.terminalOutput ?? "", MAX_FILE_BYTES),
  })
}
