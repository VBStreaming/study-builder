import type { CodexCliService } from "./codex-cli.js"
import { streamGemini } from "./gemini.js"
import {
  streamOpenAiCompatible,
  type ChatMessage,
  type ProviderStreamEvent,
} from "./openai-compatible.js"
import type { ProviderType } from "./provider-config.js"
import type { ReasoningEffort } from "./provider-config.js"

export type ProviderConnection = {
  readonly type?: ProviderType
  readonly baseUrl: string
  readonly model: string
  readonly key?: string
  readonly reasoningEffort?: ReasoningEffort
}

export async function streamProvider(options: {
  readonly connection: ProviderConnection
  readonly messages: readonly ChatMessage[]
  readonly timeoutMs: number
  readonly maxBytes: number
  readonly signal?: AbortSignal
  readonly onEvent: (event: ProviderStreamEvent) => void
  readonly codex?: CodexCliService
}): Promise<void> {
  const type = options.connection.type ?? "openai-compatible"
  const common = {
    model: options.connection.model,
    messages: options.messages,
    timeoutMs: options.timeoutMs,
    maxBytes: options.maxBytes,
    ...(options.signal === undefined ? {} : { signal: options.signal }),
    onEvent: options.onEvent,
    ...(options.connection.reasoningEffort === undefined
      ? {}
      : { reasoningEffort: options.connection.reasoningEffort }),
  }
  if (type === "codex") {
    if (options.codex === undefined) {
      options.onEvent({ kind: "error", failureKind: "auth" })
      return
    }
    await options.codex.stream(common)
    return
  }
  const key = options.connection.key
  if (key === undefined) {
    options.onEvent({ kind: "error", failureKind: "auth" })
    return
  }
  if (type === "gemini") {
    await streamGemini({
      ...common,
      baseUrl: options.connection.baseUrl,
      key,
    })
    return
  }
  await streamOpenAiCompatible({
    ...common,
    baseUrl: options.connection.baseUrl,
    key,
  })
}
