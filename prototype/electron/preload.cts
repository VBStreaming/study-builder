import electron = require("electron")

const { contextBridge, ipcRenderer } = electron

type Unsubscribe = () => void
type Listener<T> = (event: T) => void
type UnknownRecord = Readonly<Record<string, unknown>>
type WorkspaceDidChange = {
  readonly watchId: string
  readonly sequence: number
  readonly changes: readonly {
    readonly kind: "created" | "changed" | "renamed" | "removed" | "unknown"
    readonly relativePath: string
    readonly previousRelativePath?: string
    readonly revision?: number
  }[]
}

let ownedWatchId: string | null = null
let ownedTerminalSessionId: string | null = null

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

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function validIdentifier(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{1,64}$/u.test(value)
}

function validRelativePath(value: unknown): value is string {
  return typeof value === "string"
    && value.length >= 1
    && value.length <= 1_024
    && !value.includes("\0")
    && !value.startsWith("/")
    && !value.startsWith("\\\\")
    && !/^[A-Za-z]:[\\/]/u.test(value)
    && !value.split(/[\\/]/u).includes("..")
}

function parseWorkspaceDidChange(value: unknown): WorkspaceDidChange | null {
  if (!isRecord(value) || Object.keys(value).some((key) =>
    !["watchId", "sequence", "changes"].includes(key))) {
    return null
  }
  if (
    !validIdentifier(value["watchId"])
    || typeof value["sequence"] !== "number"
    || !Number.isSafeInteger(value["sequence"])
    || value["sequence"] < 0
    || !Array.isArray(value["changes"])
    || value["changes"].length > 256
  ) {
    return null
  }
  const changes: WorkspaceDidChange["changes"][number][] = []
  for (const item of value["changes"]) {
    if (!isRecord(item)) return null
    const keys = Object.keys(item)
    if (
      !Object.hasOwn(item, "kind")
      || !Object.hasOwn(item, "relativePath")
      || keys.some((key) =>
        !["kind", "relativePath", "previousRelativePath", "revision"].includes(key))
    ) {
      return null
    }
    const kind = item["kind"]
    if (
      kind !== "created"
      && kind !== "changed"
      && kind !== "renamed"
      && kind !== "removed"
      && kind !== "unknown"
    ) {
      return null
    }
    if (!validRelativePath(item["relativePath"])) return null
    const previousRelativePath = item["previousRelativePath"]
    if (
      Object.hasOwn(item, "previousRelativePath")
      && !validRelativePath(previousRelativePath)
    ) {
      return null
    }
    const revision = item["revision"]
    if (
      Object.hasOwn(item, "revision")
      && (
        typeof revision !== "number"
        || !Number.isSafeInteger(revision)
        || revision < 0
      )
    ) {
      return null
    }
    changes.push({
      kind,
      relativePath: item["relativePath"],
      ...(typeof previousRelativePath === "string"
        ? { previousRelativePath }
        : {}),
      ...(typeof revision === "number" ? { revision } : {}),
    })
  }
  return {
    watchId: value["watchId"],
    sequence: value["sequence"],
    changes,
  }
}

function subscribeWorkspace(listener: Listener<WorkspaceDidChange>): Unsubscribe {
  let lastSequence = -1
  return subscribe<unknown>("sb:workspace:did-change", (payload) => {
    const parsed = parseWorkspaceDidChange(payload)
    if (
      parsed === null
      || parsed.watchId !== ownedWatchId
      || parsed.sequence <= lastSequence
    ) {
      return
    }
    lastSequence = parsed.sequence
    listener(parsed)
  })
}

async function pickWorkspace(): Promise<unknown> {
  const result = await ipcRenderer.invoke("sb:workspace:pick")
  if (
    isRecord(result)
    && result["ok"] === true
    && Object.hasOwn(result, "value")
    && result["value"] !== null
  ) {
    ownedWatchId = null
  }
  return result
}

async function restoreWorkspace(): Promise<unknown> {
  const result = await ipcRenderer.invoke("sb:workspace:restore")
  if (
    isRecord(result)
    && result["ok"] === true
    && Object.hasOwn(result, "value")
    && result["value"] !== null
  ) {
    ownedWatchId = null
  }
  return result
}

async function watchWorkspace(): Promise<unknown> {
  const result = await ipcRenderer.invoke("sb:workspace:watch")
  if (isRecord(result) && result["ok"] === true && isRecord(result["value"])) {
    const watchId = result["value"]["watchId"]
    if (validIdentifier(watchId)) ownedWatchId = watchId
  }
  return result
}

async function unwatchWorkspace(input: unknown): Promise<unknown> {
  const result = await ipcRenderer.invoke("sb:workspace:unwatch", input)
  if (
    isRecord(result)
    && result["ok"] === true
    && isRecord(input)
    && input["watchId"] === ownedWatchId
  ) {
    ownedWatchId = null
  }
  return result
}

async function startTerminal(input: unknown): Promise<unknown> {
  const result = await ipcRenderer.invoke("sb:terminal:start", input)
  if (isRecord(result) && result["ok"] === true && isRecord(result["value"])) {
    const sessionId = result["value"]["sessionId"]
    if (validIdentifier(sessionId)) ownedTerminalSessionId = sessionId
  }
  return result
}

function subscribeTerminalData(
  listener: Listener<{ readonly sessionId: string; readonly chunk: string }>,
): Unsubscribe {
  return subscribe<unknown>("sb:terminal:data", (payload) => {
    if (
      !isRecord(payload)
      || Object.keys(payload).length !== 2
      || !validIdentifier(payload["sessionId"])
      || payload["sessionId"] !== ownedTerminalSessionId
      || typeof payload["chunk"] !== "string"
      || new TextEncoder().encode(payload["chunk"]).byteLength > 64 * 1_024
    ) {
      return
    }
    listener({ sessionId: payload["sessionId"], chunk: payload["chunk"] })
  })
}

function subscribeTerminalExit(
  listener: Listener<{
    readonly sessionId: string
    readonly exitCode: number | null
    readonly signal: number | null
    readonly summary: string
  }>,
): Unsubscribe {
  return subscribe<unknown>("sb:terminal:exit", (payload) => {
    if (
      !isRecord(payload)
      || Object.keys(payload).length !== 4
      || !validIdentifier(payload["sessionId"])
      || payload["sessionId"] !== ownedTerminalSessionId
      || (payload["exitCode"] !== null
        && (typeof payload["exitCode"] !== "number"
          || !Number.isSafeInteger(payload["exitCode"])))
      || (payload["signal"] !== null
        && (typeof payload["signal"] !== "number"
          || !Number.isSafeInteger(payload["signal"])))
      || typeof payload["summary"] !== "string"
      || new TextEncoder().encode(payload["summary"]).byteLength > 64 * 1_024
    ) {
      return
    }
    ownedTerminalSessionId = null
    listener({
      sessionId: payload["sessionId"],
      exitCode: payload["exitCode"],
      signal: payload["signal"],
      summary: payload["summary"],
    })
  })
}

const studyBuilder = {
  navigation: {
    openExternal: (input: unknown) =>
      ipcRenderer.invoke("sb:navigation:open-external", input),
  },
  appState: {
    get: () => ipcRenderer.invoke("sb:app-state:get"),
    update: (input: unknown) => ipcRenderer.invoke("sb:app-state:update", input),
  },
  wiki: {
    list: (input: unknown) => ipcRenderer.invoke("sb:wiki:list", input),
    get: (input: unknown) => ipcRenderer.invoke("sb:wiki:get", input),
    create: (input: unknown) => ipcRenderer.invoke("sb:wiki:create", input),
    update: (input: unknown) => ipcRenderer.invoke("sb:wiki:update", input),
    remove: (input: unknown) => ipcRenderer.invoke("sb:wiki:remove", input),
    savePracticeNote: (input: unknown) =>
      ipcRenderer.invoke("sb:wiki:save-practice-note", input),
  },
  workspace: {
    pick: pickWorkspace,
    restore: restoreWorkspace,
    tree: (input: unknown) => ipcRenderer.invoke("sb:workspace:tree", input),
    createDirectory: (input: unknown) =>
      ipcRenderer.invoke("sb:workspace:create-directory", input),
    rename: (input: unknown) => ipcRenderer.invoke("sb:workspace:rename", input),
    trash: (input: unknown) => ipcRenderer.invoke("sb:workspace:trash", input),
    watch: watchWorkspace,
    unwatch: unwatchWorkspace,
    initializeTemplate: (input: unknown) =>
      ipcRenderer.invoke("sb:workspace:initialize-template", input),
    onDidChange: (listener: Listener<WorkspaceDidChange>) =>
      subscribeWorkspace(listener),
  },
  environment: {
    inspect: () => ipcRenderer.invoke("sb:environment:inspect"),
  },
  file: {
    read: (input: unknown) => ipcRenderer.invoke("sb:file:read", input),
    create: (input: unknown) => ipcRenderer.invoke("sb:file:create", input),
    write: (input: unknown) => ipcRenderer.invoke("sb:file:write", input),
  },
  terminal: {
    approve: (input: unknown) => ipcRenderer.invoke("sb:terminal:approve", input),
    start: startTerminal,
    input: (input: unknown) => ipcRenderer.invoke("sb:terminal:input", input),
    resize: (input: unknown) => ipcRenderer.invoke("sb:terminal:resize", input),
    cancel: (input: unknown) => ipcRenderer.invoke("sb:terminal:cancel", input),
    onData: subscribeTerminalData,
    onExit: subscribeTerminalExit,
  },
  provider: {
    list: () => ipcRenderer.invoke("sb:provider:list"),
    listModels: (input: unknown) => ipcRenderer.invoke("sb:provider:list-models", input),
    save: (input: unknown) => ipcRenderer.invoke("sb:provider:save", input),
    test: (input: unknown) => ipcRenderer.invoke("sb:provider:test", input),
    cancelTest: (input: unknown) => ipcRenderer.invoke("sb:provider:cancel-test", input),
    setDefault: (input: unknown) => ipcRenderer.invoke("sb:provider:set-default", input),
    remove: (input: unknown) => ipcRenderer.invoke("sb:provider:remove", input),
    replaceKey: (input: unknown) => ipcRenderer.invoke("sb:provider:replace-key", input),
    clearKey: (input: unknown) => ipcRenderer.invoke("sb:provider:clear-key", input),
    authStatus: (input: unknown) => ipcRenderer.invoke("sb:provider:auth-status", input),
    login: (input: unknown) => ipcRenderer.invoke("sb:provider:login", input),
  },
  assistant: {
    preview: (input: unknown) => ipcRenderer.invoke("sb:assistant:preview", input),
    previewWiki: (input: unknown) => ipcRenderer.invoke("sb:assistant:preview-wiki", input),
    start: (input: unknown) => ipcRenderer.invoke("sb:assistant:start", input),
    cancel: (input: unknown) => ipcRenderer.invoke("sb:assistant:cancel", input),
    onChunk: <T,>(listener: Listener<T>) =>
      subscribe("sb:assistant:chunk", listener),
    onEnd: <T,>(listener: Listener<T>) =>
      subscribe("sb:assistant:end", listener),
  },
} as const

contextBridge.exposeInMainWorld("studyBuilder", studyBuilder)
