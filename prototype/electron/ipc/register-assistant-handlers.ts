import type { AssistantService } from "../assistant/assistant-service.js"
import type { ServiceHandler } from "./register-handlers.js"
import {
  validateAssistantCancel,
  validateAssistantPreview,
  validateAssistantWikiPreview,
  validateAssistantStart,
} from "./validate.js"

type AssistantMember =
  | "assistant.preview"
  | "assistant.previewWiki"
  | "assistant.start"
  | "assistant.cancel"

export type AssistantHandlers = Readonly<Record<AssistantMember, ServiceHandler>>

export function createAssistantHandlers(
  service: AssistantService,
): AssistantHandlers {
  return {
    "assistant.preview": async (input, ownerId) => {
      const parsed = validateAssistantPreview(input)
      return parsed.ok ? service.preview(ownerId, parsed.value) : parsed
    },
    "assistant.previewWiki": async (input, ownerId) => {
      const parsed = validateAssistantWikiPreview(input)
      return parsed.ok ? service.previewWiki(ownerId, parsed.value) : parsed
    },
    "assistant.start": async (input, ownerId) => {
      const parsed = validateAssistantStart(input)
      return parsed.ok ? service.start(ownerId, parsed.value) : parsed
    },
    "assistant.cancel": async (input, ownerId) => {
      const parsed = validateAssistantCancel(input)
      return parsed.ok ? service.cancel(ownerId, parsed.value) : parsed
    },
  }
}
