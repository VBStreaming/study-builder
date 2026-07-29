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

export const assistantService = {
  preview: async (context) => unwrap(await api().preview({
    relativePath: context.relativePath,
    prompt: JSON.stringify({
      question: context.question,
      page: context.page,
      step: context.step,
      terminalSummary: context.terminalSummary,
    }),
  })),
  start: async (previewToken) => {
    const requestId = crypto.randomUUID()
    return unwrap(await api().start({ previewToken, requestId }))
  },
  cancel: async (requestId) =>
    unwrap(await api().cancel({ requestId })),
  onChunk: (listener) => window.studyBuilder?.assistant.onChunk(listener) ?? (() => {}),
  onEnd: (listener) => window.studyBuilder?.assistant.onEnd(listener) ?? (() => {}),
}
