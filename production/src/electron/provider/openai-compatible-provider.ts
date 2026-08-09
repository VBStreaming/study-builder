import type {
  AssistantDeltaListener,
  AssistantProvider,
  ProviderError,
  ProviderInput,
} from "../../shared/assistant-contracts.js"
import { failure, success, type Result } from "../../shared/result.js"

type ProviderOptions = {
  readonly endpoint: string
  readonly model: string
  readonly apiKey: () => Promise<string | null>
}

type JsonRecord = Readonly<Record<string, unknown>>

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function providerError(code: ProviderError["code"], retryable: boolean): ProviderError {
  const messages: Record<ProviderError["code"], string> = {
    AUTH: "AI Provider 인증이 필요합니다.",
    CANCELLED: "AI 요청을 취소했습니다.",
    NETWORK: "AI Provider에 연결하지 못했습니다.",
    RATE_LIMIT: "AI Provider 요청 한도를 초과했습니다.",
    UNAVAILABLE: "AI Provider가 올바른 응답을 반환하지 않았습니다.",
  }
  return { code, message: messages[code], retryable }
}

function responseText(value: unknown): string | null {
  if (!isRecord(value) || !Array.isArray(value["choices"])) return null
  const choice = value["choices"][0]
  if (!isRecord(choice) || !isRecord(choice["message"]) || typeof choice["message"]["content"] !== "string") return null
  return choice["message"]["content"]
}

function responseDelta(value: unknown): string | null {
  if (!isRecord(value) || !Array.isArray(value["choices"])) return null
  const choice = value["choices"][0]
  if (!isRecord(choice) || !isRecord(choice["delta"]) || typeof choice["delta"]["content"] !== "string") return null
  return choice["delta"]["content"]
}

async function readStream(response: Response, onDelta: AssistantDeltaListener): Promise<Result<string, ProviderError>> {
  if (response.body === null) return failure(providerError("UNAVAILABLE", false))
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""
  let answer = ""
  const consume = (line: string): boolean => {
    if (!line.startsWith("data:")) return false
    const data = line.slice(5).trim()
    if (data === "[DONE]") return true
    try {
      const delta = responseDelta(JSON.parse(data))
      if (delta !== null) {
        answer += delta
        onDelta(delta)
      }
      return false
    } catch (error) {
      if (error instanceof SyntaxError) throw new Error("provider stream payload is invalid", { cause: error })
      throw error
    }
  }
  while (true) {
    const chunk = await reader.read()
    buffer += decoder.decode(chunk.value ?? new Uint8Array(), { stream: !chunk.done })
    const lines = buffer.split("\n")
    buffer = lines.pop() ?? ""
    if (lines.some(consume)) return success(answer)
    if (chunk.done) return success(answer)
  }
}

export class OpenAICompatibleProvider implements AssistantProvider {
  constructor(private readonly options: ProviderOptions) {}

  async complete(input: ProviderInput) {
    return this.request(input, false, undefined)
  }

  async stream(input: ProviderInput, onDelta: AssistantDeltaListener) {
    return this.request(input, true, onDelta)
  }

  private async request(
    input: ProviderInput,
    streaming: boolean,
    onDelta: AssistantDeltaListener | undefined,
  ): Promise<Result<string, ProviderError>> {
    let apiKey: string | null
    try {
      apiKey = await this.options.apiKey()
    } catch (error) {
      if (!(error instanceof Error)) throw error
      return failure(providerError("AUTH", false))
    }
    if (apiKey === null || apiKey.length === 0) return failure(providerError("AUTH", false))
    try {
      const response = await fetch(this.options.endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
          ...(streaming ? { accept: "text/event-stream" } : {}),
        },
        body: JSON.stringify({
          model: this.options.model,
          ...(streaming ? { stream: true } : {}),
          messages: [
            { role: "system", content: `Project context:\n${JSON.stringify(input.context)}` },
            ...input.messages,
          ],
        }),
        signal: input.signal,
      })
      if (response.status === 401 || response.status === 403) return failure(providerError("AUTH", false))
      if (response.status === 429) return failure(providerError("RATE_LIMIT", true))
      if (!response.ok) return failure(providerError("UNAVAILABLE", response.status >= 500))
      if (streaming && onDelta !== undefined) return readStream(response, onDelta)
      const text = responseText(await response.json())
      return text === null ? failure(providerError("UNAVAILABLE", false)) : success(text)
    } catch (error) {
      return error instanceof DOMException && error.name === "AbortError"
        ? failure(providerError("CANCELLED", false))
        : failure(providerError("NETWORK", true))
    }
  }
}
