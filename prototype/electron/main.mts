import { fileURLToPath } from "node:url"
import { join } from "node:path"
import {
  app,
  BrowserWindow,
  ipcMain,
  shell,
  type OnHeadersReceivedListenerDetails,
} from "electron"
import { registerIpcHandlers } from "./ipc/register-handlers.js"
import { createAppHandlers } from "./ipc/register-app-handlers.js"
import { createProviderHandlers } from "./ipc/register-provider-handlers.js"
import { createAssistantHandlers } from "./ipc/register-assistant-handlers.js"
import { createWorkspaceHandlers } from "./ipc/register-workspace-handlers.js"
import { createTerminalHandlers } from "./ipc/register-terminal-handlers.js"
import { createEnvironmentHandlers } from "./ipc/register-environment-handlers.js"
import {
  createRendererTarget,
  hardenWebPreferences,
  installWebContentsGuards,
} from "./ipc/security.js"
import { createServices } from "./services/create-services.js"
import { ProviderConfigStore, providerRequiresApiKey } from "./provider/provider-config.js"
import { SecretVault } from "./provider/secret-vault.js"
import { CodexCliService } from "./provider/codex-cli.js"
import { AppRepository } from "./storage/app-repository.js"
import { JsonStore } from "./storage/json-store.js"
import { WorkspaceService } from "./workspace/workspace-service.js"
import { WorkspaceTemplateService } from "./workspace/workspace-template.js"
import { EnvironmentService } from "./environment/environment-service.js"
import { ApprovalStore } from "./terminal/approval-store.js"
import { TerminalService } from "./terminal/terminal-service.js"
import { AssistantService } from "./assistant/assistant-service.js"
import { installShutdownGuard } from "./lifecycle/shutdown-guard.js"
import { createWindowChromeOptions } from "./window-chrome.js"
import {
  providerEncryption,
  storageFailureInjection,
  workspacePicker,
  workspaceRenameFailureInjection,
  workspaceTrashItem,
} from "./runtime-injections.js"

const preloadPath = fileURLToPath(new URL("./preload.cjs", import.meta.url))
const packagedUrl = new URL("../client/index.html", import.meta.url).href
let mainWindow: BrowserWindow | null = null

app.setName("Study Builder")

function reportTerminalCleanupFailure(): void {
  process.stderr.write("Study Builder could not stop an active terminal process.\n")
}

function createMainWindow(): BrowserWindow {
  const target = createRendererTarget(
    process.env["ELECTRON_RENDERER_URL"],
    packagedUrl,
  )
  const window = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    show: false,
    title: "Study Builder",
    backgroundColor: "#f7f8f6",
    autoHideMenuBar: true,
    ...createWindowChromeOptions(process.platform),
    webPreferences: hardenWebPreferences(preloadPath),
  })
  const repository = new AppRepository(
    new JsonStore({
      userDataRoot: app.getPath("userData"),
      clock: () => new Date(),
      ...storageFailureInjection(),
    }),
    () => new Date(),
  )
  const providerDirectory = join(app.getPath("userData"), "study-builder", "providers")
  const vault = new SecretVault({
    directory: providerDirectory,
    encryption: providerEncryption(),
  })
  const providerStore = new ProviderConfigStore({
    directory: providerDirectory,
    vault,
  })
  const codexService = new CodexCliService({
    runtimeDirectory: join(providerDirectory, "codex-runtime"),
  })
  const workspaceService = new WorkspaceService({
    showOpenDialog: workspacePicker(window),
    trashItem: workspaceTrashItem(),
    recentWorkspaceFile: join(
      app.getPath("userData"),
      "study-builder",
      "recent-workspace.json",
    ),
    ...workspaceRenameFailureInjection(),
  })
  const templateArchivePath = app.isPackaged
    ? join(process.resourcesPath, "templates", "spring-boot-rest.zip")
    : fileURLToPath(
        new URL("../../resources/templates/spring-boot-rest.zip", import.meta.url),
      )
  const environmentService = new EnvironmentService({
    workspaceRoot: () => workspaceService.currentRoot(),
  })
  const templateService = new WorkspaceTemplateService({
    workspaceRoot: () => workspaceService.currentRoot(),
    archivePath: templateArchivePath,
  })
  const environmentHandlers = createEnvironmentHandlers({
    environment: environmentService,
    templates: templateService,
  })
  const workspaceHandlers = createWorkspaceHandlers({
    service: workspaceService,
    emit: (ownerId, event) => {
      if (ownerId === window.webContents.id && !window.webContents.isDestroyed()) {
        window.webContents.send("sb:workspace:did-change", event)
      }
    },
  })
  const terminalService = new TerminalService({
    approvals: new ApprovalStore(),
    workspaceRoot: () => workspaceService.currentRoot(),
    emitData: (ownerId, event) => {
      if (ownerId === window.webContents.id && !window.webContents.isDestroyed()) {
        window.webContents.send("sb:terminal:data", event)
      }
    },
    emitExit: (ownerId, event) => {
      if (ownerId === window.webContents.id && !window.webContents.isDestroyed()) {
        window.webContents.send("sb:terminal:exit", event)
      }
    },
    reportCleanupFailure: reportTerminalCleanupFailure,
  })
  const terminalHandlers = createTerminalHandlers(terminalService)
  const assistantService = new AssistantService({
    codex: codexService,
    readFile: (input) => workspaceService.readFile(input),
    readWikiDocument: (documentId) => repository.getWikiDocument(documentId),
    terminalSummary: (ownerId) => terminalService.contextSummary(ownerId),
    provider: async () => {
      const selected = await providerStore.getDefault()
      return {
        type: selected.type,
        baseUrl: selected.baseUrl,
        model: selected.model,
        reasoningEffort: selected.reasoningEffort,
        ...(providerRequiresApiKey(selected.type)
          ? { key: await providerStore.getKey(selected.id) }
          : {}),
      }
    },
    emitChunk: (ownerId, event) => {
      if (ownerId === window.webContents.id && !window.webContents.isDestroyed()) {
        window.webContents.send("sb:assistant:chunk", event)
      }
    },
    emitEnd: (ownerId, event) => {
      if (ownerId === window.webContents.id && !window.webContents.isDestroyed()) {
        window.webContents.send("sb:assistant:end", event)
      }
    },
  })
  const services = createServices(
    undefined,
    createAppHandlers(repository),
    createProviderHandlers({ store: providerStore, codex: codexService }),
    workspaceHandlers,
    terminalHandlers,
    createAssistantHandlers(assistantService),
    environmentHandlers,
    async (input) => {
      const { url } = input as { readonly url: string }
      await shell.openExternal(url, { activate: true })
      return { ok: true, value: { opened: true } }
    },
  )
  const removeHandlers = registerIpcHandlers({
    ipcMain,
    ownerId: window.webContents.id,
    target,
    services: services.handlers,
  })
  const removeGuards = installWebContentsGuards(
    {
      onWillNavigate: (listener) => window.webContents.on("will-navigate", listener),
      removeWillNavigate: (listener) =>
        window.webContents.removeListener("will-navigate", listener),
      setWindowOpenHandler: (handler) =>
        window.webContents.setWindowOpenHandler(handler),
      onWillDownload: (listener) =>
        window.webContents.session.on("will-download", listener),
      removeWillDownload: (listener) =>
        window.webContents.session.removeListener("will-download", listener),
      setCspHandler: (handler) => {
        if (handler === null) {
          window.webContents.session.webRequest.onHeadersReceived(null)
          return
        }
        window.webContents.session.webRequest.onHeadersReceived(
          (details: OnHeadersReceivedListenerDetails, callback) => {
            callback({ responseHeaders: handler(details) })
          },
        )
      },
    },
    target,
  )
  let active = true
  let handlersActive = true
  const removeIpcHandlers = (): void => {
    if (!handlersActive) return
    handlersActive = false
    removeHandlers()
  }
  const dispose = async (): Promise<boolean> => {
    if (active) {
      active = false
      removeGuards()
      vault.clearSession()
      assistantService.dispose()
      codexService.dispose()
    }
    return services.dispose()
  }
  const removeShutdownGuard = installShutdownGuard({
    onBeforeQuit: (listener) => app.on("before-quit", listener),
    removeBeforeQuit: (listener) => app.removeListener("before-quit", listener),
    onWindowClose: (listener) => window.on("close", listener),
    removeWindowClose: (listener) => window.removeListener("close", listener),
    quitApp: () => app.quit(),
    closeWindow: () => window.close(),
    dispose,
    reportFailure: reportTerminalCleanupFailure,
  })

  window.once("ready-to-show", () => window.show())
  window.once("closed", () => {
    if (mainWindow === window) mainWindow = null
    removeIpcHandlers()
    void dispose().then((cleaned) => {
      if (cleaned) removeShutdownGuard()
      else reportTerminalCleanupFailure()
    })
  })
  if (target.kind === "development") {
    void window.loadURL(target.url)
  } else {
    void window.loadFile(fileURLToPath(target.url))
  }
  return window
}

function focusMainWindow(): void {
  if (mainWindow === null) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.focus()
}

function failStartup(error: unknown): void {
  const message = error instanceof Error
    ? "Study Builder failed to start.\n"
    : "Study Builder failed to start with an unknown error.\n"
  process.stderr.write(message)
  app.exit(1)
}

function startApplication(): void {
  try {
    mainWindow = createMainWindow()
  } catch (error) {
    if (error instanceof Error) {
      failStartup(error)
      return
    }
    failStartup(error)
  }
}

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on("second-instance", focusMainWindow)
  app.on("window-all-closed", () => app.quit())
  app.on("activate", () => {
    if (mainWindow === null) startApplication()
  })
  void app.whenReady().then(startApplication, failStartup)
}
