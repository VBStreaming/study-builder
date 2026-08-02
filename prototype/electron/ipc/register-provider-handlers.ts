import {
  IpcContractError,
  providerFailure,
  type IpcResult,
} from "./errors.js"
import type { ServiceHandler } from "./register-handlers.js"
import {
  validateProviderAuthStatus,
  validateProviderCancelTest,
  validateProviderClearKey,
  validateProviderLogin,
  validateProviderListModels,
  validateProviderRemove,
  validateProviderReplaceKey,
  validateProviderSave,
  validateProviderSetDefault,
  validateProviderTest,
} from "./validate.js"
import type { CodexCliService } from "../provider/codex-cli.js"
import type { ProviderConfigStore } from "../provider/provider-config.js"
import { streamProvider } from "../provider/provider-adapter.js"
import type { ProviderStreamEvent } from "../provider/openai-compatible.js"

type ProviderMember =
  | "provider.list"
  | "provider.listModels"
  | "provider.save"
  | "provider.test"
  | "provider.cancelTest"
  | "provider.setDefault"
  | "provider.remove"
  | "provider.replaceKey"
  | "provider.clearKey"
  | "provider.authStatus"
  | "provider.login"

type ProviderHandlerOptions = {
  readonly store: ProviderConfigStore
  readonly codex?: CodexCliService
  readonly now?: () => number
}

function success<T>(value: T): IpcResult<T> {
  return { ok: true, value }
}

export function createProviderHandlers(
  options: ProviderHandlerOptions,
): Readonly<Record<ProviderMember, ServiceHandler>> {
  const requests = new Map<string, AbortController>()
  const now = options.now ?? Date.now

  return {
    "provider.list": async () => success(await options.store.list()),
    "provider.listModels": async (input) => {
      const parsed = validateProviderListModels(input)
      if (!parsed.ok) return parsed
      const provider = await options.store.get(parsed.value.providerId)
      if (provider.type === "codex") {
        return success({ models: provider.model ? [provider.model] : [] })
      }
      const key = await options.store.getKey(provider.id)
      const response = await fetch(`${provider.baseUrl}/models`, {
        headers: provider.type === "gemini"
          ? { "x-goog-api-key": key }
          : { authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(15_000),
      })
      if (!response.ok) return providerFailure(
        response.status === 401 || response.status === 403
          ? "auth"
          : response.status === 429
            ? "rate-limit"
            : response.status >= 500 ? "server" : "protocol",
      )
      const payload: unknown = await response.json()
      const candidates = typeof payload === "object" && payload !== null
        ? provider.type === "gemini" && "models" in payload
          ? payload.models
          : "data" in payload ? payload.data : []
        : []
      const models = Array.isArray(candidates)
        ? candidates.flatMap((candidate) => {
            if (typeof candidate !== "object" || candidate === null) return []
            const raw = "id" in candidate ? candidate.id : "name" in candidate ? candidate.name : null
            if (typeof raw !== "string") return []
            if (
              provider.type === "gemini"
              && "supportedGenerationMethods" in candidate
              && Array.isArray(candidate.supportedGenerationMethods)
              && !candidate.supportedGenerationMethods.includes("generateContent")
            ) return []
            const model = raw.replace(/^models\//u, "").trim()
            return model && model.length <= 200 ? [model] : []
          }).slice(0, 500).sort((left, right) => left.localeCompare(right))
        : []
      return success({ models: [...new Set(models)] })
    },
    "provider.save": async (input) => {
      const parsed = validateProviderSave(input)
      if (!parsed.ok) return parsed
      return success(await options.store.save(parsed.value))
    },
    "provider.test": async (input, ownerId) => {
      const parsed = validateProviderTest(input)
      if (!parsed.ok) return parsed
      const requestKey = `${ownerId}:${parsed.value.requestId}`
      if (requests.has(requestKey)) throw new IpcContractError("CONFLICT")
      const provider = await options.store.get(parsed.value.providerId)
      if (provider.type === "codex") {
        if (options.codex === undefined) return providerFailure("auth")
        const status = await options.codex.authStatus()
        if (!status.installed || !status.loggedIn) return providerFailure("auth")
        return success({
          requestId: parsed.value.requestId,
          latencyMs: 0,
          model: provider.model || "Codex CLI default",
        })
      }
      const key = await options.store.getKey(provider.id)
      const controller = new AbortController()
      const startedAt = now()
      const terminal: { event: ProviderStreamEvent | null } = { event: null }
      requests.set(requestKey, controller)
      try {
        await streamProvider({
          connection: {
            type: provider.type,
            baseUrl: provider.baseUrl,
            model: provider.model,
            reasoningEffort: provider.reasoningEffort,
            key,
          },
          ...(options.codex === undefined ? {} : { codex: options.codex }),
          messages: [{ role: "user", content: "Reply with exactly: pong" }],
          timeoutMs: 15_000,
          maxBytes: 1_024 * 1_024,
          signal: controller.signal,
          onEvent: (event) => {
            if (event.kind !== "chunk") terminal.event = event
          },
        })
      } finally {
        requests.delete(requestKey)
      }
      if (terminal.event?.kind === "cancelled") throw new IpcContractError("CANCELLED")
      if (terminal.event?.kind === "error") return providerFailure(terminal.event.failureKind)
      if (terminal.event?.kind !== "done") return providerFailure("protocol")
      return success({
        requestId: parsed.value.requestId,
        latencyMs: Math.max(0, now() - startedAt),
        model: provider.model,
      })
    },
    "provider.cancelTest": async (input, ownerId) => {
      const parsed = validateProviderCancelTest(input)
      if (!parsed.ok) return parsed
      const controller = requests.get(`${ownerId}:${parsed.value.requestId}`)
      controller?.abort()
      return success({
        requestId: parsed.value.requestId,
        cancelled: controller !== undefined,
      })
    },
    "provider.setDefault": async (input) => {
      const parsed = validateProviderSetDefault(input)
      if (!parsed.ok) return parsed
      return success(await options.store.setDefault(parsed.value.providerId))
    },
    "provider.remove": async (input) => {
      const parsed = validateProviderRemove(input)
      if (!parsed.ok) return parsed
      await options.store.remove(parsed.value.providerId)
      return success({ providerId: parsed.value.providerId })
    },
    "provider.replaceKey": async (input) => {
      const parsed = validateProviderReplaceKey(input)
      if (!parsed.ok) return parsed
      return success(await options.store.replaceKey(
        parsed.value.providerId,
        parsed.value.apiKey,
        parsed.value.persistKey,
        parsed.value.sessionOnlyConfirmed,
      ))
    },
    "provider.clearKey": async (input) => {
      const parsed = validateProviderClearKey(input)
      if (!parsed.ok) return parsed
      return success(await options.store.clearKey(parsed.value.providerId))
    },
    "provider.authStatus": async (input) => {
      const parsed = validateProviderAuthStatus(input)
      if (!parsed.ok) return parsed
      const provider = await options.store.get(parsed.value.providerId)
      if (provider.type !== "codex") throw new IpcContractError("INVALID_INPUT")
      if (options.codex === undefined) throw new IpcContractError("UNAVAILABLE")
      return success(await options.codex.authStatus())
    },
    "provider.login": async (input) => {
      const parsed = validateProviderLogin(input)
      if (!parsed.ok) return parsed
      const provider = await options.store.get(parsed.value.providerId)
      if (provider.type !== "codex") throw new IpcContractError("INVALID_INPUT")
      if (options.codex === undefined) throw new IpcContractError("UNAVAILABLE")
      return success(await options.codex.login(true))
    },
  }
}
