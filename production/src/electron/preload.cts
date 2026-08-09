import electron = require("electron")
import type { StudyBuilderApi } from "../shared/electron-api.js"
import type { WorkspaceChange } from "../shared/filesystem-contracts.js"
import type { TerminalDataListener, TerminalExitListener } from "../shared/terminal-contracts.js"
import type { AssistantDeltaListener } from "../shared/assistant-contracts.js"

const { contextBridge, ipcRenderer } = electron

const api: StudyBuilderApi = {
  workspace: {
    pick: () => ipcRenderer.invoke("workspace:pick"),
    restore: () => ipcRenderer.invoke("workspace:restore"),
    list: (relativePath = "") => ipcRenderer.invoke("workspace:list", relativePath),
    onChanged: (listener) => {
      const callback = (_event: Electron.IpcRendererEvent, change: WorkspaceChange): void => listener(change)
      ipcRenderer.on("workspace:changed", callback)
      return () => ipcRenderer.removeListener("workspace:changed", callback)
    },
  },
  file: {
    read: (relativePath) => ipcRenderer.invoke("file:read", { relativePath }),
    create: (relativePath, content = "") => ipcRenderer.invoke("file:create", { relativePath, content }),
    createDirectory: (relativePath) => ipcRenderer.invoke("workspace:create-directory", { relativePath }),
    write: (input) => ipcRenderer.invoke("file:write", input),
    rename: (input) => ipcRenderer.invoke("workspace:rename", input),
    trash: (input) => ipcRenderer.invoke("workspace:trash", input),
  },
  terminal: {
    open: (size) => ipcRenderer.invoke("terminal:open", size),
    write: (data) => ipcRenderer.invoke("terminal:write", data),
    resize: (size) => ipcRenderer.invoke("terminal:resize", size),
    close: () => ipcRenderer.invoke("terminal:close"),
    onData: (listener: TerminalDataListener) => {
      const callback = (_event: Electron.IpcRendererEvent, data: string): void => listener(data)
      ipcRenderer.on("terminal:data", callback)
      return () => ipcRenderer.removeListener("terminal:data", callback)
    },
    onExit: (listener: TerminalExitListener) => {
      const callback = (_event: Electron.IpcRendererEvent, value: { readonly exitCode: number; readonly signal: number }): void => listener(value.exitCode, value.signal)
      ipcRenderer.on("terminal:exit", callback)
      return () => ipcRenderer.removeListener("terminal:exit", callback)
    },
  },
  assistant: {
    ask: (request) => ipcRenderer.invoke("assistant:ask", request),
    cancel: () => ipcRenderer.invoke("assistant:cancel"),
    reset: () => ipcRenderer.invoke("assistant:reset"),
    onDelta: (listener: AssistantDeltaListener) => {
      const callback = (_event: Electron.IpcRendererEvent, delta: string): void => listener(delta)
      ipcRenderer.on("assistant:delta", callback)
      return () => ipcRenderer.removeListener("assistant:delta", callback)
    },
  },
}

contextBridge.exposeInMainWorld("studyBuilder", api)
