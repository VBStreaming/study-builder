import {
  IpcContractError,
  providerFailure,
  type IpcResult,
} from "./errors.js"
import type { ServiceHandler } from "./register-handlers.js"
import {
  validateProviderCancelTest,
  validateProviderClearKey,
  validateProviderRemove,
  validateProviderReplaceKey,
  validateProviderSave,
  validateProviderSetDefault,
  validateProviderTest,
} from "./validate.js"
import type { ProviderConfigStore } from "../provider/provider-config.js"
import {
  streamOpenAiCompatible,
  type ProviderStreamEvent,
} from "../provider/openai-compatible.js"

type ProviderMember =
  | "provider.list"
  | "provider.save"
  | "provider.test"
  | "provider.cancelTest"
  | "provider.setDefault"
  | "provider.remove"
  | "provider.replaceKey"
  | "provider.clearKey"

type ProviderHandlerOptions = {
  readonly store: ProviderConfigStore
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
      const key = await options.store.getKey(provider.id)
      const controller = new AbortController()
      const startedAt = now()
      const terminal: { event: ProviderStreamEvent | null } = { event: null }
      requests.set(requestKey, controller)
      try {
        await streamOpenAiCompatible({
          baseUrl: provider.baseUrl,
          model: provider.model,
          key,
          messages: [{ role: "user", content: "ping" }],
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
      if (terminal.event?.kind === "cancelled") {
        throw new IpcContractError("CANCELLED")
      }
      if (terminal.event?.kind === "error") {
        return providerFailure(terminal.event.failureKind)
      }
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
      return success(
        await options.store.replaceKey(
          parsed.value.providerId,
          parsed.value.apiKey,
          parsed.value.persistKey,
          parsed.value.sessionOnlyConfirmed,
        ),
      )
    },
    "provider.clearKey": async (input) => {
      const parsed = validateProviderClearKey(input)
      if (!parsed.ok) return parsed
      return success(await options.store.clearKey(parsed.value.providerId))
    },
  }
}
