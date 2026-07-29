import { failure, type IpcResult } from "../ipc/errors.js"
import type { AppHandlers } from "../ipc/register-app-handlers.js"
import type { InvokeMember, ServiceHandler } from "../ipc/register-handlers.js"

export type ServiceCollection = {
  readonly handlers: Readonly<Record<InvokeMember, ServiceHandler>>
  readonly dispose: () => void
}

const unavailable: ServiceHandler = async (): Promise<IpcResult<never>> =>
  failure("UNAVAILABLE")

export function createServices(
  placeholder: ServiceHandler = unavailable,
  appHandlers?: AppHandlers,
): ServiceCollection {
  let active = true
  const handler: ServiceHandler = async (input, ownerId) =>
    active ? placeholder(input, ownerId) : failure("UNAVAILABLE")
  return {
    handlers: {
      "appState.get": appHandlers?.["appState.get"] ?? handler,
      "appState.update": appHandlers?.["appState.update"] ?? handler,
      "wiki.list": appHandlers?.["wiki.list"] ?? handler,
      "wiki.get": appHandlers?.["wiki.get"] ?? handler,
      "wiki.create": appHandlers?.["wiki.create"] ?? handler,
      "wiki.update": appHandlers?.["wiki.update"] ?? handler,
      "wiki.remove": appHandlers?.["wiki.remove"] ?? handler,
      "wiki.savePracticeNote": appHandlers?.["wiki.savePracticeNote"] ?? handler,
      "workspace.pick": handler,
      "workspace.tree": handler,
      "file.read": handler,
      "file.write": handler,
      "terminal.approve": handler,
      "terminal.start": handler,
      "terminal.resize": handler,
      "terminal.cancel": handler,
      "provider.list": handler,
      "provider.save": handler,
      "provider.test": handler,
      "provider.cancelTest": handler,
      "provider.setDefault": handler,
      "provider.remove": handler,
      "provider.replaceKey": handler,
      "provider.clearKey": handler,
      "assistant.preview": handler,
      "assistant.start": handler,
      "assistant.cancel": handler,
    },
    dispose(): void {
      active = false
    },
  }
}
