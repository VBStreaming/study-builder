import {
  failure,
  toPublicFailure,
  type IpcResult,
} from "./errors.js"
import { isTrustedIpcSender, type RendererTarget } from "./security.js"
import { INPUT_VALIDATORS } from "./validate.js"

export const INVOKE_CHANNELS = {
  "navigation.openExternal": "sb:navigation:open-external",
  "appState.get": "sb:app-state:get",
  "appState.update": "sb:app-state:update",
  "wiki.list": "sb:wiki:list",
  "wiki.get": "sb:wiki:get",
  "wiki.create": "sb:wiki:create",
  "wiki.update": "sb:wiki:update",
  "wiki.remove": "sb:wiki:remove",
  "wiki.savePracticeNote": "sb:wiki:save-practice-note",
  "workspace.pick": "sb:workspace:pick",
  "workspace.restore": "sb:workspace:restore",
  "workspace.tree": "sb:workspace:tree",
  "file.read": "sb:file:read",
  "file.create": "sb:file:create",
  "file.write": "sb:file:write",
  "workspace.createDirectory": "sb:workspace:create-directory",
  "workspace.rename": "sb:workspace:rename",
  "workspace.trash": "sb:workspace:trash",
  "workspace.watch": "sb:workspace:watch",
  "workspace.unwatch": "sb:workspace:unwatch",
  "workspace.initializeTemplate": "sb:workspace:initialize-template",
  "environment.inspect": "sb:environment:inspect",
  "terminal.approve": "sb:terminal:approve",
  "terminal.start": "sb:terminal:start",
  "terminal.input": "sb:terminal:input",
  "terminal.resize": "sb:terminal:resize",
  "terminal.cancel": "sb:terminal:cancel",
  "provider.list": "sb:provider:list",
  "provider.listModels": "sb:provider:list-models",
  "provider.save": "sb:provider:save",
  "provider.test": "sb:provider:test",
  "provider.cancelTest": "sb:provider:cancel-test",
  "provider.setDefault": "sb:provider:set-default",
  "provider.remove": "sb:provider:remove",
  "provider.replaceKey": "sb:provider:replace-key",
  "provider.clearKey": "sb:provider:clear-key",
  "provider.authStatus": "sb:provider:auth-status",
  "provider.login": "sb:provider:login",
  "assistant.preview": "sb:assistant:preview",
  "assistant.previewWiki": "sb:assistant:preview-wiki",
  "assistant.start": "sb:assistant:start",
  "assistant.cancel": "sb:assistant:cancel",
} as const

export type InvokeMember = keyof typeof INVOKE_CHANNELS
const INVOKE_MEMBERS = [
  "navigation.openExternal",
  "appState.get",
  "appState.update",
  "wiki.list",
  "wiki.get",
  "wiki.create",
  "wiki.update",
  "wiki.remove",
  "wiki.savePracticeNote",
  "workspace.pick",
  "workspace.restore",
  "workspace.tree",
  "file.read",
  "file.create",
  "file.write",
  "workspace.createDirectory",
  "workspace.rename",
  "workspace.trash",
  "workspace.watch",
  "workspace.unwatch",
  "workspace.initializeTemplate",
  "environment.inspect",
  "terminal.approve",
  "terminal.start",
  "terminal.input",
  "terminal.resize",
  "terminal.cancel",
  "provider.list",
  "provider.listModels",
  "provider.save",
  "provider.test",
  "provider.cancelTest",
  "provider.setDefault",
  "provider.remove",
  "provider.replaceKey",
  "provider.clearKey",
  "provider.authStatus",
  "provider.login",
  "assistant.preview",
  "assistant.previewWiki",
  "assistant.start",
  "assistant.cancel",
] as const satisfies readonly InvokeMember[]
type InputValidator = (value: unknown) => IpcResult<unknown>
export type ServiceHandler = (
  input: unknown,
  ownerId: number,
) => Promise<IpcResult<unknown>>
type IpcEventLike = Parameters<typeof isTrustedIpcSender>[0]
type IpcRegistrar = {
  readonly handle: (
    channel: string,
    handler: (event: IpcEventLike, input?: unknown) => Promise<IpcResult<unknown>>,
  ) => void
  readonly removeHandler: (channel: string) => void
}

const VALIDATORS: Readonly<Record<InvokeMember, InputValidator | null>> = {
  "navigation.openExternal": INPUT_VALIDATORS["navigation.openExternal"],
  "appState.get": null,
  "appState.update": INPUT_VALIDATORS["appState.update"],
  "wiki.list": INPUT_VALIDATORS["wiki.list"],
  "wiki.get": INPUT_VALIDATORS["wiki.get"],
  "wiki.create": INPUT_VALIDATORS["wiki.create"],
  "wiki.update": INPUT_VALIDATORS["wiki.update"],
  "wiki.remove": INPUT_VALIDATORS["wiki.remove"],
  "wiki.savePracticeNote": INPUT_VALIDATORS["wiki.savePracticeNote"],
  "workspace.pick": null,
  "workspace.restore": null,
  "workspace.tree": INPUT_VALIDATORS["workspace.tree"],
  "file.read": INPUT_VALIDATORS["file.read"],
  "file.create": INPUT_VALIDATORS["file.create"],
  "file.write": INPUT_VALIDATORS["file.write"],
  "workspace.createDirectory": INPUT_VALIDATORS["workspace.createDirectory"],
  "workspace.rename": INPUT_VALIDATORS["workspace.rename"],
  "workspace.trash": INPUT_VALIDATORS["workspace.trash"],
  "workspace.watch": null,
  "workspace.unwatch": INPUT_VALIDATORS["workspace.unwatch"],
  "workspace.initializeTemplate": INPUT_VALIDATORS["workspace.initializeTemplate"],
  "environment.inspect": null,
  "terminal.approve": INPUT_VALIDATORS["terminal.approve"],
  "terminal.start": INPUT_VALIDATORS["terminal.start"],
  "terminal.input": INPUT_VALIDATORS["terminal.input"],
  "terminal.resize": INPUT_VALIDATORS["terminal.resize"],
  "terminal.cancel": INPUT_VALIDATORS["terminal.cancel"],
  "provider.list": null,
  "provider.listModels": INPUT_VALIDATORS["provider.listModels"],
  "provider.save": INPUT_VALIDATORS["provider.save"],
  "provider.test": INPUT_VALIDATORS["provider.test"],
  "provider.cancelTest": INPUT_VALIDATORS["provider.cancelTest"],
  "provider.setDefault": INPUT_VALIDATORS["provider.setDefault"],
  "provider.remove": INPUT_VALIDATORS["provider.remove"],
  "provider.replaceKey": INPUT_VALIDATORS["provider.replaceKey"],
  "provider.clearKey": INPUT_VALIDATORS["provider.clearKey"],
  "provider.authStatus": INPUT_VALIDATORS["provider.authStatus"],
  "provider.login": INPUT_VALIDATORS["provider.login"],
  "assistant.preview": INPUT_VALIDATORS["assistant.preview"],
  "assistant.previewWiki": INPUT_VALIDATORS["assistant.previewWiki"],
  "assistant.start": INPUT_VALIDATORS["assistant.start"],
  "assistant.cancel": INPUT_VALIDATORS["assistant.cancel"],
}

export function registerIpcHandlers(options: {
  readonly ipcMain: IpcRegistrar
  readonly ownerId: number
  readonly target: RendererTarget
  readonly services: Readonly<Record<InvokeMember, ServiceHandler>>
}): () => void {
  let active = true

  for (const invokeMember of INVOKE_MEMBERS) {
    const channel = INVOKE_CHANNELS[invokeMember]
    options.ipcMain.handle(channel, async (event, input) => {
      if (!isTrustedIpcSender(event, options.ownerId, options.target)) {
        return failure("PERMISSION_DENIED")
      }
      const validator = VALIDATORS[invokeMember]
      const parsed =
        validator === null
          ? input === undefined
            ? { ok: true as const, value: undefined }
            : failure("INVALID_INPUT")
          : validator(input)
      if (!parsed.ok) return parsed
      try {
        return await options.services[invokeMember](parsed.value, options.ownerId)
      } catch (error) {
        return error instanceof Error
          ? toPublicFailure(error)
          : failure("UNAVAILABLE")
      }
    })
  }

  return (): void => {
    if (!active) return
    active = false
    for (const channel of Object.values(INVOKE_CHANNELS)) {
      options.ipcMain.removeHandler(channel)
    }
  }
}
