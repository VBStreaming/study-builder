import { IpcContractError } from "../ipc/errors.js"
import { SseParser } from "./sse-parser.js"

export type ChatMessage = {
  readonly role: "system" | "user" | "assistant"
  readonly content: string
}

export type ProviderStreamEvent =
  | { readonly kind: "chunk"; readonly text: string }
  | { readonly kind: "done" }
  | { readonly kind: "cancelled" }
  | { readonly kind: "error"; readonly code: "PROVIDER_ERROR" }

type StreamOptions = {
  readonly baseUrl: string
  readonly model: string
  readonly key: string
  readonly messages: readonly ChatMessage[]
  readonly timeoutMs: number
  readonly maxBytes: number
  readonly signal?: AbortSignal
  readonly onEvent: (event: ProviderStreamEvent) => void
}

function chunkText(value: unknown): string {
  if (typeof value !== "object" || value === null || !("choices" in value)) {
    throw new IpcContractError("PROVIDER_ERROR", "invalid-provider-event")
  }
  const choices = value.choices
  if (!Array.isArray(choices) || choices.length === 0) return ""
  const first = choices[0]
  if (typeof first !== "object" || first === null || !("delta" in first)) return ""
  const delta = first.delta
  if (typeof delta !== "object" || delta === null || !("content" in delta)) return ""
  return typeof delta.content === "string" ? delta.content : ""
}

function parseEvent(data: string): ProviderStreamEvent | null {
  if (data.trim() === "[DONE]") return { kind: "done" }
  try {
    const text = chunkText(JSON.parse(data))
    return text.length === 0 ? null : { kind: "chunk", text }
  } catch (error) {
    if (error instanceof SyntaxError || error instanceof IpcContractError) {
      throw new IpcContractError("PROVIDER_ERROR", "invalid-provider-event")
    }
    throw error
  }
}

export async function streamOpenAiCompatible(
  options: StreamOptions,
): Promise<void> {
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
    const response = await fetch(`${options.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        accept: "text/event-stream",
        authorization: `Bearer ${options.key}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: options.model,
        messages: options.messages,
        stream: true,
      }),
      signal: controller.signal,
    })
    if (!response.ok || response.body === null) {
      emitTerminal({ kind: "error", code: "PROVIDER_ERROR" })
      return
    }
    const parser = new SseParser(options.maxBytes)
    const reader = response.body.getReader()
    while (!terminal) {
      const result = await reader.read()
      const chunks = result.done ? parser.finish() : parser.push(result.value)
      for (const data of chunks) {
        const event = parseEvent(data)
        if (event === null) continue
        if (event.kind === "done") {
          emitTerminal(event)
          await reader.cancel()
          break
        }
        options.onEvent(event)
      }
      if (result.done) break
    }
    if (!terminal) emitTerminal({ kind: "error", code: "PROVIDER_ERROR" })
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      emitTerminal(
        timedOut || options.signal?.aborted !== true
          ? { kind: "error", code: "PROVIDER_ERROR" }
          : { kind: "cancelled" },
      )
      return
    }
    if (error instanceof IpcContractError || error instanceof TypeError) {
      emitTerminal({ kind: "error", code: "PROVIDER_ERROR" })
      return
    }
    throw error
  } finally {
    clearTimeout(timeout)
    options.signal?.removeEventListener("abort", cancel)
  }
}
