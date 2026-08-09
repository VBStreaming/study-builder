import type { Result } from "./result.js"

export type AssistantMessage = {
  readonly role: "user" | "assistant"
  readonly content: string
}

export type AssistantContext = {
  readonly tree: readonly string[]
  readonly files: readonly { readonly relativePath: string; readonly content: string }[]
  readonly selectedText: string | null
  readonly terminalOutput: string
}

export type AssistantRequest = {
  readonly question: string
  readonly selectedPath?: string
  readonly selectedText?: string
  readonly terminalOutput?: string
}

export type ProviderInput = {
  readonly messages: readonly AssistantMessage[]
  readonly context: AssistantContext
  readonly signal: AbortSignal
}

export type AssistantDeltaListener = (delta: string) => void

export type ProviderError = {
  readonly code: "AUTH" | "CANCELLED" | "NETWORK" | "RATE_LIMIT" | "UNAVAILABLE"
  readonly message: string
  readonly retryable: boolean
}

export type AssistantProvider = {
  readonly complete: (input: ProviderInput) => Promise<Result<string, ProviderError>>
  readonly stream?: (input: ProviderInput, onDelta: AssistantDeltaListener) => Promise<Result<string, ProviderError>>
}

export type ConversationError = ProviderError | {
  readonly code: "BUSY" | "INVALID_INPUT" | "CONTEXT_ERROR"
  readonly message: string
  readonly retryable: boolean
}

export type ConversationReply = {
  readonly message: AssistantMessage
  readonly context: AssistantContext
  readonly history: readonly AssistantMessage[]
}
