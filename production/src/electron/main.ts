import { app, BrowserWindow, dialog, ipcMain, shell, type IpcMainInvokeEvent } from "electron"
import { fileURLToPath } from "node:url"
import { dirname, join } from "node:path"
import { JsonWorkspaceStore } from "./persistence/workspace-store.js"
import { FileSystemService } from "./workspace/filesystem-service.js"
import { WorkspaceSession } from "./workspace/workspace-session.js"
import { TerminalService, terminalError } from "./terminal/terminal-service.js"
import { ConversationService } from "./assistant/conversation-service.js"
import { OpenAICompatibleProvider } from "./provider/openai-compatible-provider.js"
import { failure } from "../shared/result.js"
import { filesystemError } from "./workspace/path-policy.js"
import type { StudyBuilderApi } from "../shared/electron-api.js"

const currentDirectory = dirname(fileURLToPath(import.meta.url))
let windowInstance: BrowserWindow | null = null
let runtime: {
  readonly session: WorkspaceSession
  readonly files: FileSystemService
  readonly terminal: TerminalService
  readonly assistant: ConversationService
} | null = null

function isRecord(input: unknown): input is Record<string, unknown> {
  return typeof input === "object" && input !== null && !Array.isArray(input)
}

function record(input: unknown): Record<string, unknown> | null {
  return isRecord(input) ? input : null
}

function stringField(input: unknown, key: string): string | null {
  const values = record(input)
  const value = values?.[key]
  return typeof value === "string" ? value : null
}

type InvokeHandler = (input: unknown) => Promise<unknown>

function guarded(handler: InvokeHandler): (event: IpcMainInvokeEvent, input: unknown) => Promise<unknown> {
  return (event, input) => {
    if (windowInstance === null || event.sender !== windowInstance.webContents) {
      return Promise.resolve(failure(filesystemError("PERMISSION_DENIED")))
    }
    return handler(input)
  }
}

async function watchCurrentWorkspace(): Promise<void> {
  const active = runtime
  if (active === null || windowInstance === null) return
  active.files.stopWatch()
  await active.files.watch((change) => {
    windowInstance?.webContents.send("workspace:changed", change)
    if (change.kind === "error") void watchCurrentWorkspace()
  })
}

function registerHandlers(): void {
  ipcMain.handle("workspace:pick", guarded(async () => {
    const active = runtime
    if (active === null) return failure(filesystemError("CLOSED"))
    const picked = await active.session.pick()
    if (picked.ok) {
      active.terminal.close()
      active.assistant.reset()
      await watchCurrentWorkspace()
    }
    return picked
  }))
  ipcMain.handle("workspace:restore", guarded(async () => {
    const active = runtime
    if (active === null) return failure(filesystemError("CLOSED"))
    const restored = await active.session.restore()
    if (restored.ok && restored.value.lifecycle === "ready") {
      active.terminal.close()
      active.assistant.reset()
      await watchCurrentWorkspace()
    } else {
      active.terminal.close()
      active.files.stopWatch()
    }
    return restored
  }))
  ipcMain.handle("workspace:list", guarded(async (input: unknown) => {
    const active = runtime
    if (active === null) return failure(filesystemError("CLOSED"))
    return active.files.list(input === undefined ? "" : typeof input === "string" ? input : "\0")
  }))
  ipcMain.handle("file:read", guarded(async (input: unknown) => {
    const active = runtime
    if (active === null) return failure(filesystemError("CLOSED"))
    return active.files.read(stringField(input, "relativePath") ?? "\0")
  }))
  ipcMain.handle("file:create", guarded(async (input: unknown) => {
    const active = runtime
    if (active === null) return failure(filesystemError("CLOSED"))
    const path = stringField(input, "relativePath")
    const content = record(input)?.["content"]
    return path === null || (content !== undefined && typeof content !== "string")
      ? failure(filesystemError("INVALID_PATH"))
      : active.files.createFile(path, content ?? "")
  }))
  ipcMain.handle("workspace:create-directory", guarded(async (input: unknown) => {
    const active = runtime
    if (active === null) return failure(filesystemError("CLOSED"))
    return active.files.createDirectory(stringField(input, "relativePath") ?? "\0")
  }))
  ipcMain.handle("file:write", guarded(async (input: unknown) => {
    const active = runtime
    if (active === null) return failure(filesystemError("CLOSED"))
    const values = record(input)
    const relativePath = stringField(input, "relativePath")
    const content = values?.["content"]
    const expectedRevision = values?.["expectedRevision"]
    return relativePath === null || typeof content !== "string" || typeof expectedRevision !== "string"
      ? failure(filesystemError("INVALID_PATH"))
      : active.files.write({ relativePath, content, expectedRevision })
  }))
  ipcMain.handle("workspace:rename", guarded(async (input: unknown) => {
    const active = runtime
    if (active === null) return failure(filesystemError("CLOSED"))
    const values = record(input)
    const fromRelativePath = stringField(input, "fromRelativePath")
    const toRelativePath = stringField(input, "toRelativePath")
    const expectedRevision = values?.["expectedRevision"]
    return fromRelativePath === null || toRelativePath === null || typeof expectedRevision !== "string"
      ? failure(filesystemError("INVALID_PATH"))
      : active.files.rename({ fromRelativePath, toRelativePath, expectedRevision })
  }))
  ipcMain.handle("workspace:trash", guarded(async (input: unknown) => {
    const active = runtime
    if (active === null) return failure(filesystemError("CLOSED"))
    const values = record(input)
    const relativePath = stringField(input, "relativePath")
    const expectedRevision = values?.["expectedRevision"]
    const confirmed = values?.["confirmed"]
    return relativePath === null || typeof expectedRevision !== "string" || typeof confirmed !== "boolean"
      ? failure(filesystemError("INVALID_PATH"))
      : active.files.trash({ relativePath, expectedRevision, confirmed })
  }))
  ipcMain.handle("terminal:open", guarded(async (input: unknown) => {
    const active = runtime
    if (active === null) return failure(terminalError("CLOSED"))
    const values = record(input)
    const cols = typeof values?.["cols"] === "number" ? values["cols"] : 0
    const rows = typeof values?.["rows"] === "number" ? values["rows"] : 0
    return active.terminal.open(
      { cols, rows },
      (data) => windowInstance?.webContents.send("terminal:data", data),
      (exitCode, signal) => windowInstance?.webContents.send("terminal:exit", { exitCode, signal }),
    )
  }))
  ipcMain.handle("terminal:write", guarded(async (input: unknown) => {
    const active = runtime
    if (active === null) return failure(terminalError("CLOSED"))
    return typeof input === "string"
      ? active.terminal.write(input)
      : failure(terminalError("INVALID_INPUT"))
  }))
  ipcMain.handle("terminal:resize", guarded(async (input: unknown) => {
    const active = runtime
    if (active === null) return failure(terminalError("CLOSED"))
    const values = record(input)
    const cols = typeof values?.["cols"] === "number" ? values["cols"] : 0
    const rows = typeof values?.["rows"] === "number" ? values["rows"] : 0
    return active.terminal.resize({ cols, rows })
  }))
  ipcMain.handle("terminal:close", guarded(async () => {
    const active = runtime
    return active === null ? failure(terminalError("CLOSED")) : active.terminal.close()
  }))
  ipcMain.handle("assistant:ask", guarded(async (input: unknown) => {
    const active = runtime
    if (active === null) return failure({ code: "CONTEXT_ERROR", message: "Assistant가 종료되었습니다.", retryable: true })
    const values = record(input)
    const question = stringField(input, "question")
    if (question === null) return failure({ code: "INVALID_INPUT", message: "질문을 입력해 주세요.", retryable: false })
    const request = {
      question,
      ...(typeof values?.["selectedPath"] === "string" ? { selectedPath: values["selectedPath"] } : {}),
      ...(typeof values?.["selectedText"] === "string" ? { selectedText: values["selectedText"] } : {}),
      ...(typeof values?.["terminalOutput"] === "string" ? { terminalOutput: values["terminalOutput"] } : {}),
    }
    return active.assistant.ask(request, (delta) => windowInstance?.webContents.send("assistant:delta", delta))
  }))
  ipcMain.handle("assistant:cancel", guarded(async () => {
    const active = runtime
    if (active === null) return failure({ code: "CONTEXT_ERROR", message: "Assistant가 종료되었습니다.", retryable: true })
    active.assistant.cancel()
    return { ok: true, value: null }
  }))
  ipcMain.handle("assistant:reset", guarded(async () => {
    const active = runtime
    if (active === null) return failure({ code: "CONTEXT_ERROR", message: "Assistant가 종료되었습니다.", retryable: true })
    active.assistant.reset()
    return { ok: true, value: null }
  }))
}

async function createWindow(): Promise<void> {
  windowInstance = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: join(currentDirectory, "preload.cjs"),
    },
  })
  await windowInstance.loadFile(join(currentDirectory, "../renderer/index.html"))
}

app.whenReady().then(async () => {
  const store = new JsonWorkspaceStore({
    filePath: join(app.getPath("userData"), "production-workspace.json"),
  })
  const session = new WorkspaceSession({
    picker: async () => {
      const selection = await dialog.showOpenDialog({ properties: ["openDirectory", "createDirectory"] })
      return selection.canceled ? null : selection.filePaths[0] ?? null
    },
    store,
  })
  const files = new FileSystemService(session, async (path) => shell.trashItem(path))
  runtime = {
    session,
    files,
    terminal: new TerminalService(session),
    assistant: new ConversationService(
      new OpenAICompatibleProvider({
        endpoint: process.env["OPENAI_BASE_URL"] ?? "https://api.openai.com/v1/chat/completions",
        model: process.env["OPENAI_MODEL"] ?? "gpt-4o-mini",
        apiKey: async () => process.env["OPENAI_API_KEY"] ?? null,
      }),
      files,
    ),
  }
  registerHandlers()
  await createWindow()
})

app.on("before-quit", () => {
  runtime?.terminal.close()
  runtime?.assistant.cancel()
  runtime?.files.close()
  runtime = null
})

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit()
})

export type { StudyBuilderApi }
