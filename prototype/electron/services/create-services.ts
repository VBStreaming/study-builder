import { failure, type IpcResult } from "../ipc/errors.js"
import type { AppHandlers } from "../ipc/register-app-handlers.js"
import type { createProviderHandlers } from "../ipc/register-provider-handlers.js"
import type { AssistantHandlers } from "../ipc/register-assistant-handlers.js"
import type { WorkspaceHandlers } from "../ipc/register-workspace-handlers.js"
import type { TerminalHandlers } from "../ipc/register-terminal-handlers.js"
import type { EnvironmentHandlers } from "../ipc/register-environment-handlers.js"
import type { InvokeMember, ServiceHandler } from "../ipc/register-handlers.js"

type ProviderHandlers = ReturnType<typeof createProviderHandlers>

export type ServiceCollection = {
  readonly handlers: Readonly<Record<InvokeMember, ServiceHandler>>
  readonly dispose: () => Promise<boolean>
}

const unavailable: ServiceHandler = async (): Promise<IpcResult<never>> =>
  failure("UNAVAILABLE")

export function createServices(
  placeholder: ServiceHandler = unavailable,
  appHandlers?: AppHandlers,
  providerHandlers?: ProviderHandlers,
  workspaceHandlers?: WorkspaceHandlers,
  terminalHandlers?: TerminalHandlers,
  assistantHandlers?: AssistantHandlers,
  environmentHandlers?: EnvironmentHandlers,
  openExternal?: ServiceHandler,
): ServiceCollection {
  let active = true
  const handler: ServiceHandler = async (input, ownerId) =>
    active ? placeholder(input, ownerId) : failure("UNAVAILABLE")
  return {
    handlers: {
      "navigation.openExternal": openExternal ?? handler,
      "appState.get": appHandlers?.["appState.get"] ?? handler,
      "appState.update": appHandlers?.["appState.update"] ?? handler,
      "wiki.list": appHandlers?.["wiki.list"] ?? handler,
      "wiki.get": appHandlers?.["wiki.get"] ?? handler,
      "wiki.create": appHandlers?.["wiki.create"] ?? handler,
      "wiki.update": appHandlers?.["wiki.update"] ?? handler,
      "wiki.remove": appHandlers?.["wiki.remove"] ?? handler,
      "wiki.savePracticeNote": appHandlers?.["wiki.savePracticeNote"] ?? handler,
      "workspace.pick": workspaceHandlers?.handlers["workspace.pick"] ?? handler,
      "workspace.restore": workspaceHandlers?.handlers["workspace.restore"] ?? handler,
      "workspace.tree": workspaceHandlers?.handlers["workspace.tree"] ?? handler,
      "file.read": workspaceHandlers?.handlers["file.read"] ?? handler,
      "file.create": workspaceHandlers?.handlers["file.create"] ?? handler,
      "file.write": workspaceHandlers?.handlers["file.write"] ?? handler,
      "workspace.createDirectory": workspaceHandlers?.handlers["workspace.createDirectory"] ?? handler,
      "workspace.rename": workspaceHandlers?.handlers["workspace.rename"] ?? handler,
      "workspace.trash": workspaceHandlers?.handlers["workspace.trash"] ?? handler,
      "workspace.watch": workspaceHandlers?.handlers["workspace.watch"] ?? handler,
      "workspace.unwatch": workspaceHandlers?.handlers["workspace.unwatch"] ?? handler,
      "workspace.initializeTemplate": environmentHandlers?.["workspace.initializeTemplate"] ?? handler,
      "environment.inspect": environmentHandlers?.["environment.inspect"] ?? handler,
      "terminal.approve": terminalHandlers?.handlers["terminal.approve"] ?? handler,
      "terminal.start": terminalHandlers?.handlers["terminal.start"] ?? handler,
      "terminal.input": terminalHandlers?.handlers["terminal.input"] ?? handler,
      "terminal.resize": terminalHandlers?.handlers["terminal.resize"] ?? handler,
      "terminal.cancel": terminalHandlers?.handlers["terminal.cancel"] ?? handler,
      "provider.list": providerHandlers?.["provider.list"] ?? handler,
      "provider.listModels": providerHandlers?.["provider.listModels"] ?? handler,
      "provider.save": providerHandlers?.["provider.save"] ?? handler,
      "provider.test": providerHandlers?.["provider.test"] ?? handler,
      "provider.cancelTest": providerHandlers?.["provider.cancelTest"] ?? handler,
      "provider.setDefault": providerHandlers?.["provider.setDefault"] ?? handler,
      "provider.remove": providerHandlers?.["provider.remove"] ?? handler,
      "provider.replaceKey": providerHandlers?.["provider.replaceKey"] ?? handler,
      "provider.clearKey": providerHandlers?.["provider.clearKey"] ?? handler,
      "provider.authStatus": providerHandlers?.["provider.authStatus"] ?? handler,
      "provider.login": providerHandlers?.["provider.login"] ?? handler,
      "assistant.preview": assistantHandlers?.["assistant.preview"] ?? handler,
      "assistant.previewWiki": assistantHandlers?.["assistant.previewWiki"] ?? handler,
      "assistant.start": assistantHandlers?.["assistant.start"] ?? handler,
      "assistant.cancel": assistantHandlers?.["assistant.cancel"] ?? handler,
    },
    async dispose(): Promise<boolean> {
      if (active) {
        active = false
        workspaceHandlers?.dispose()
      }
      return terminalHandlers === undefined
        ? true
        : terminalHandlers.dispose()
    },
  }
}
