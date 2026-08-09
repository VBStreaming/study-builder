import { contextBridge, ipcRenderer } from "electron"
import type { StudyBuilderApi } from "../shared/electron-api.js"
import type { WorkspaceChange } from "../shared/filesystem-contracts.js"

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
}

contextBridge.exposeInMainWorld("studyBuilder", api)
