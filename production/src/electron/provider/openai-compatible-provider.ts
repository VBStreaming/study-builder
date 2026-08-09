import type {
  AssistantProvider,
  ProviderError,
  ProviderInput,
} from "../../shared/assistant-contracts.js"
import { failure, success } from "../../shared/result.js"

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

export class OpenAICompatibleProvider implements AssistantProvider {
  constructor(private readonly options: ProviderOptions) {}

  async complete(input: ProviderInput) {
    let apiKey: string | null
    try {
      apiKey = await this.options.apiKey()
    } catch {
      return failure(providerError("AUTH", false))
    }
    if (apiKey === null || apiKey.length === 0) return failure(providerError("AUTH", false))
    try {
      const response = await fetch(this.options.endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: this.options.model,
          messages: [
            {
              role: "system",
              content: `Project context:\n${JSON.stringify(input.context)}`,
            },
            ...input.messages,
          ],
        }),
        signal: input.signal,
      })
      if (response.status === 401 || response.status === 403) return failure(providerError("AUTH", false))
      if (response.status === 429) return failure(providerError("RATE_LIMIT", true))
      if (!response.ok) return failure(providerError("UNAVAILABLE", response.status >= 500))
      const text = responseText(await response.json())
      return text === null ? failure(providerError("UNAVAILABLE", false)) : success(text)
    } catch (error) {
      return error instanceof DOMException && error.name === "AbortError"
        ? failure(providerError("CANCELLED", false))
        : failure(providerError("NETWORK", true))
    }
  }
}
