import { IpcContractError } from "../ipc/errors.js"
import {
  type ChatMessage,
  type ProviderFailureKind,
  type ProviderStreamEvent,
} from "./openai-compatible.js"
import { SseParser } from "./sse-parser.js"

type GeminiStreamOptions = {
  readonly baseUrl: string
  readonly model: string
  readonly key: string
  readonly messages: readonly ChatMessage[]
  readonly timeoutMs: number
  readonly maxBytes: number
  readonly signal?: AbortSignal
  readonly onEvent: (event: ProviderStreamEvent) => void
}

function responseFailure(status: number): ProviderFailureKind {
  if (status === 401 || status === 403) return "auth"
  if (status === 429) return "rate-limit"
  return status >= 500 ? "server" : "protocol"
}

function requestBody(messages: readonly ChatMessage[]): Readonly<Record<string, unknown>> {
  const system = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content)
    .join("\n\n")
  const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = []
  for (const message of messages) {
    if (message.role === "system") continue
    const role = message.role === "assistant" ? "model" : "user"
    const previous = contents.at(-1)
    if (previous?.role === role) previous.parts.push({ text: message.content })
    else contents.push({ role, parts: [{ text: message.content }] })
  }
  return {
    ...(system.length === 0
      ? {}
      : { systemInstruction: { parts: [{ text: system }] } }),
    contents,
  }
}

function eventText(data: string): string {
  let value: unknown
  try {
    value = JSON.parse(data)
  } catch {
    throw new IpcContractError("PROVIDER_ERROR", "invalid-gemini-event")
  }
  if (typeof value !== "object" || value === null || !("candidates" in value)) {
    throw new IpcContractError("PROVIDER_ERROR", "invalid-gemini-event")
  }
  const candidates = value.candidates
  if (!Array.isArray(candidates) || candidates.length === 0) return ""
  const candidate = candidates[0]
  if (typeof candidate !== "object" || candidate === null || !("content" in candidate)) return ""
  const content = candidate.content
  if (typeof content !== "object" || content === null || !("parts" in content)) return ""
  const parts = content.parts
  if (!Array.isArray(parts)) return ""
  return parts.map((part) =>
    typeof part === "object" && part !== null && "text" in part && typeof part.text === "string"
      ? part.text
      : "",
  ).join("")
}

export async function streamGemini(options: GeminiStreamOptions): Promise<void> {
  const controller = new AbortController()
  let terminal = false
  let timedOut = false
  const emitTerminal = (
    event: Extract<ProviderStreamEvent, { readonly kind: "done" | "cancelled" | "error" }>,
  ): void => {
    if (terminal) return
    terminal = true
    options.onEvent(event)
  }
  const cancel = (): void => controller.abort()
  options.signal?.addEventListener("abort", cancel, { once: true })
  if (options.signal?.aborted) controller.abort()
  const timeout = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, options.timeoutMs)

  try {
    const endpoint = `${options.baseUrl}/models/${encodeURIComponent(options.model)}:streamGenerateContent?alt=sse`
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        accept: "text/event-stream",
        "content-type": "application/json",
        "x-goog-api-key": options.key,
      },
      body: JSON.stringify(requestBody(options.messages)),
      signal: controller.signal,
    })
    if (!response.ok) {
      emitTerminal({ kind: "error", failureKind: responseFailure(response.status) })
      return
    }
    if (response.body === null) {
      emitTerminal({ kind: "error", failureKind: "protocol" })
      return
    }
    const parser = new SseParser(options.maxBytes)
    const reader = response.body.getReader()
    while (!terminal) {
      const result = await reader.read()
      const events = result.done ? parser.finish() : parser.push(result.value)
      for (const data of events) {
        const text = eventText(data)
        if (text.length > 0) options.onEvent({ kind: "chunk", text })
      }
      if (result.done) break
    }
    if (!terminal) emitTerminal({ kind: "done" })
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      emitTerminal(timedOut
        ? { kind: "error", failureKind: "timeout" }
        : { kind: "cancelled" })
      return
    }
    if (error instanceof IpcContractError) {
      emitTerminal({ kind: "error", failureKind: "protocol" })
      return
    }
    if (error instanceof TypeError) {
      emitTerminal({ kind: "error", failureKind: "network" })
      return
    }
    throw error
  } finally {
    clearTimeout(timeout)
    options.signal?.removeEventListener("abort", cancel)
  }
}
