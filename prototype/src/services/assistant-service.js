export class AssistantServiceError extends Error {
  constructor(error) {
    super(error.message)
    this.name = "AssistantServiceError"
    this.code = error.code
    this.retryable = error.retryable
  }
}

function api() {
  if (window.studyBuilder?.assistant === undefined) {
    throw new AssistantServiceError({
      code: "UNAVAILABLE",
      message: "데스크톱 앱에서만 AI 도움을 사용할 수 있습니다.",
      retryable: false,
    })
  }
  return window.studyBuilder.assistant
}

function unwrap(result) {
  if (result.ok) return result.value
  throw new AssistantServiceError(result.error)
}

function utf8Head(value, maximumBytes) {
  const encoder = new TextEncoder()
  if (encoder.encode(value).byteLength <= maximumBytes) return value
  let low = 0
  let high = value.length
  while (low < high) {
    const middle = Math.ceil((low + high) / 2)
    if (encoder.encode(value.slice(0, middle)).byteLength <= maximumBytes) low = middle
    else high = middle - 1
  }
  return value.slice(0, low)
}

function compactHistory(history = []) {
  return history
    .filter(
      (message) =>
        (message.role === "user" || message.role === "assistant")
        && typeof message.content === "string"
        && message.content.trim() !== "",
    )
    .slice(-8)
    .map((message) => ({
      role: message.role,
      content: utf8Head(message.content, 4096),
    }))
}

export const assistantService = {
  preview: async (context) => unwrap(await api().preview({
    relativePath: context.relativePath,
    prompt: JSON.stringify({
      question: context.question,
      page: context.page,
      step: context.step,
      terminalSummary: context.terminalSummary ?? "",
      includeTerminal: context.includeTerminal !== false,
      relatedPaths: (context.relatedPaths ?? []).slice(0, 8),
      history: compactHistory(context.history),
    }),
  })),
  previewWiki: async (context) => unwrap(await api().previewWiki(context)),
  start: async (previewToken, requestId = crypto.randomUUID()) =>
    unwrap(await api().start({ previewToken, requestId })),
  cancel: async (requestId) =>
    unwrap(await api().cancel({ requestId })),
  onChunk: (listener) => window.studyBuilder?.assistant.onChunk(listener) ?? (() => {}),
  onEnd: (listener) => window.studyBuilder?.assistant.onEnd(listener) ?? (() => {}),
}
