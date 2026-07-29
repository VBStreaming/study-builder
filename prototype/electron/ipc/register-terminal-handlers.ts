import type { ServiceHandler } from "./register-handlers.js"
import {
  validateTerminalApprove,
  validateTerminalCancel,
  validateTerminalResize,
  validateTerminalStart,
} from "./validate.js"
import type { TerminalService } from "../terminal/terminal-service.js"

type TerminalMember =
  | "terminal.approve"
  | "terminal.start"
  | "terminal.resize"
  | "terminal.cancel"

export type TerminalHandlers = {
  readonly handlers: Readonly<Record<TerminalMember, ServiceHandler>>
  readonly dispose: () => Promise<boolean>
}

export function createTerminalHandlers(service: TerminalService): TerminalHandlers {
  return {
    handlers: {
      "terminal.approve": async (input, ownerId) => {
        const parsed = validateTerminalApprove(input)
        return parsed.ok ? service.approve(ownerId, parsed.value) : parsed
      },
      "terminal.start": async (input, ownerId) => {
        const parsed = validateTerminalStart(input)
        return parsed.ok ? service.start(ownerId, parsed.value) : parsed
      },
      "terminal.resize": async (input, ownerId) => {
        const parsed = validateTerminalResize(input)
        return parsed.ok ? service.resize(ownerId, parsed.value) : parsed
      },
      "terminal.cancel": async (input, ownerId) => {
        const parsed = validateTerminalCancel(input)
        return parsed.ok ? service.cancel(ownerId, parsed.value) : parsed
      },
    },
    dispose: () => service.dispose(),
  }
}
