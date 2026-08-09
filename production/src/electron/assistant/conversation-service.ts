import { randomUUID } from "node:crypto"
import { failure, success, type Result } from "../../shared/result.js"
import type {
  AssistantMessage,
  AssistantProvider,
  AssistantDeltaListener,
  AssistantRequest,
  ConversationError,
  ConversationReply,
} from "../../shared/assistant-contracts.js"
import type { FileSystemService } from "../workspace/filesystem-service.js"
import { buildAssistantContext } from "./context-policy.js"

function invalidInput(): ConversationError {
  return { code: "INVALID_INPUT", message: "질문을 입력해 주세요.", retryable: false }
}

export class ConversationService {
  private readonly history: AssistantMessage[] = []
  private active: AbortController | null = null

  constructor(
    private readonly provider: AssistantProvider,
    private readonly files: FileSystemService,
  ) {}

  async ask(request: AssistantRequest, onDelta?: AssistantDeltaListener): Promise<Result<ConversationReply, ConversationError>> {
    if (request.question.trim().length === 0) return failure(invalidInput())
    if (this.active !== null) return failure({ code: "BUSY", message: "이전 답변을 기다리는 중입니다.", retryable: false })
    const controller = new AbortController()
    this.active = controller
    try {
      const context = await buildAssistantContext(this.files, request)
      if (!context.ok) return context
      const user: AssistantMessage = { role: "user", content: request.question }
      this.history.push(user)
      const input = { messages: [...this.history], context: context.value, signal: controller.signal }
      const response = this.provider.stream === undefined
        ? await this.provider.complete(input)
        : await this.provider.stream(input, onDelta ?? (() => undefined))
      if (!response.ok) return failure(response.error)
      const assistant: AssistantMessage = { role: "assistant", content: response.value }
      this.history.push(assistant)
      return success({ message: assistant, context: context.value, history: [...this.history] })
    } finally {
      this.active = null
    }
  }

  cancel(): void {
    this.active?.abort()
    this.active = null
  }

  reset(): void {
    this.cancel()
    this.history.length = 0
  }

  conversationId(): string {
    return randomUUID()
  }

  historySnapshot(): readonly AssistantMessage[] {
    return [...this.history]
  }
}
