import electron = require("electron")

const { contextBridge, ipcRenderer } = electron

type Unsubscribe = () => void
type Listener<T> = (event: T) => void

function invoke(channel: string, input?: unknown): Promise<unknown> {
  return input === undefined
    ? ipcRenderer.invoke(channel)
    : ipcRenderer.invoke(channel, input)
}

function subscribe<T>(channel: string, listener: Listener<T>): Unsubscribe {
  const wrapped = (_event: Electron.IpcRendererEvent, payload: T): void =>
    listener(payload)
  let active = true
  ipcRenderer.on(channel, wrapped)
  return (): void => {
    if (!active) return
    active = false
    ipcRenderer.removeListener(channel, wrapped)
  }
}

const studyBuilder = {
  appState: {
    get: () => invoke("sb:app-state:get"),
    update: (input: unknown) => invoke("sb:app-state:update", input),
  },
  wiki: {
    list: (input: unknown) => invoke("sb:wiki:list", input),
    get: (input: unknown) => invoke("sb:wiki:get", input),
    create: (input: unknown) => invoke("sb:wiki:create", input),
    update: (input: unknown) => invoke("sb:wiki:update", input),
    remove: (input: unknown) => invoke("sb:wiki:remove", input),
    savePracticeNote: (input: unknown) =>
      invoke("sb:wiki:save-practice-note", input),
  },
  workspace: {
    pick: () => invoke("sb:workspace:pick"),
    tree: (input: unknown) => invoke("sb:workspace:tree", input),
  },
  file: {
    read: (input: unknown) => invoke("sb:file:read", input),
    write: (input: unknown) => invoke("sb:file:write", input),
  },
  terminal: {
    approve: (input: unknown) => invoke("sb:terminal:approve", input),
    start: (input: unknown) => invoke("sb:terminal:start", input),
    resize: (input: unknown) => invoke("sb:terminal:resize", input),
    cancel: (input: unknown) => invoke("sb:terminal:cancel", input),
    onData: <T,>(listener: Listener<T>) =>
      subscribe("sb:terminal:data", listener),
    onExit: <T,>(listener: Listener<T>) =>
      subscribe("sb:terminal:exit", listener),
  },
  provider: {
    list: () => invoke("sb:provider:list"),
    save: (input: unknown) => invoke("sb:provider:save", input),
    test: (input: unknown) => invoke("sb:provider:test", input),
    cancelTest: (input: unknown) => invoke("sb:provider:cancel-test", input),
    setDefault: (input: unknown) => invoke("sb:provider:set-default", input),
    remove: (input: unknown) => invoke("sb:provider:remove", input),
    replaceKey: (input: unknown) => invoke("sb:provider:replace-key", input),
    clearKey: (input: unknown) => invoke("sb:provider:clear-key", input),
  },
  assistant: {
    preview: (input: unknown) => invoke("sb:assistant:preview", input),
    start: (input: unknown) => invoke("sb:assistant:start", input),
    cancel: (input: unknown) => invoke("sb:assistant:cancel", input),
    onChunk: <T,>(listener: Listener<T>) =>
      subscribe("sb:assistant:chunk", listener),
    onEnd: <T,>(listener: Listener<T>) =>
      subscribe("sb:assistant:end", listener),
  },
} as const

contextBridge.exposeInMainWorld("studyBuilder", studyBuilder)
