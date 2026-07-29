import { fileURLToPath } from "node:url"
import { basename, isAbsolute, join } from "node:path"
import { mkdir, rename, writeFile } from "node:fs/promises"
import {
  app,
  BrowserWindow,
  dialog,
  ipcMain,
  safeStorage,
  shell,
  type OnHeadersReceivedListenerDetails,
} from "electron"
import { registerIpcHandlers } from "./ipc/register-handlers.js"
import { createAppHandlers } from "./ipc/register-app-handlers.js"
import { createProviderHandlers } from "./ipc/register-provider-handlers.js"
import { createWorkspaceHandlers } from "./ipc/register-workspace-handlers.js"
import { createTerminalHandlers } from "./ipc/register-terminal-handlers.js"
import {
  createRendererTarget,
  hardenWebPreferences,
  installWebContentsGuards,
} from "./ipc/security.js"
import { createServices } from "./services/create-services.js"
import { ProviderConfigStore } from "./provider/provider-config.js"
import { SecretVault, type Encryption } from "./provider/secret-vault.js"
import { AppRepository } from "./storage/app-repository.js"
import { JsonStore } from "./storage/json-store.js"
import { WorkspaceService } from "./workspace/workspace-service.js"
import type { NativeDirectoryPicker } from "./workspace/workspace-picker.js"
import { ApprovalStore } from "./terminal/approval-store.js"
import { TerminalService } from "./terminal/terminal-service.js"

const preloadPath = fileURLToPath(new URL("./preload.cjs", import.meta.url))
const packagedUrl = new URL("../client/index.html", import.meta.url).href
let mainWindow: BrowserWindow | null = null
let disposeWindow: (() => void) | null = null

class InjectedStorageFailure extends Error {}
class InjectedWorkspaceRenameFailure extends Error {}

function storageFailureInjection(): {
  readonly beforeRename?: () => Promise<void>
} {
  return process.env["NODE_ENV"] === "test" &&
    process.env["STUDY_BUILDER_TEST_FAIL_WRITES"] === "1"
    ? {
        beforeRename: async () => {
          throw new InjectedStorageFailure()
        },
      }
    : {}
}

function providerEncryption(): Encryption {
  if (
    process.env["NODE_ENV"] === "test" &&
    process.env["STUDY_BUILDER_TEST_DISABLE_ENCRYPTION"] === "1"
  ) {
    return {
      isEncryptionAvailable: () => false,
      encryptString: (value) => Buffer.from(value),
      decryptString: (value) => value.toString("utf8"),
    }
  }
  return safeStorage
}

function workspacePicker(window: BrowserWindow): NativeDirectoryPicker {
  const injectedRoot = process.env["STUDY_BUILDER_TEST_WORKSPACE"]
  if (
    process.env["NODE_ENV"] === "test"
    && injectedRoot !== undefined
    && isAbsolute(injectedRoot)
  ) {
    return async () => ({ canceled: false, filePaths: [injectedRoot] })
  }
  return (options) => dialog.showOpenDialog(window, {
    properties: [...options.properties],
  })
}

function workspaceTrashItem(): (target: string) => Promise<void> {
  if (
    process.env["NODE_ENV"] === "test"
    && process.env["STUDY_BUILDER_TEST_RENAME_FAILURE"] === "directory-trash"
  ) {
    return async () => {
      throw new InjectedWorkspaceRenameFailure()
    }
  }
  const injectedTrashRoot = process.env["STUDY_BUILDER_TEST_TRASH_DIR"]
  if (
    process.env["NODE_ENV"] === "test"
    && injectedTrashRoot !== undefined
    && isAbsolute(injectedTrashRoot)
  ) {
    return async (target) => {
      await mkdir(injectedTrashRoot, { recursive: true })
      await rename(target, join(injectedTrashRoot, basename(target)))
    }
  }
  return (target) => shell.trashItem(target)
}

function workspaceRenameFailureInjection(): {
  readonly copyFileExclusive?: (source: string, destination: string) => Promise<void>
  readonly copyDirectoryExclusive?: (source: string, destination: string) => Promise<void>
  readonly retireFile?: (source: string) => Promise<void>
  readonly afterCopy?: (
    kind: "file" | "directory",
    source: string,
    destination: string,
  ) => Promise<void>
} {
  if (process.env["NODE_ENV"] !== "test") return {}
  switch (process.env["STUDY_BUILDER_TEST_RENAME_FAILURE"]) {
    case "file-copy":
      return {
        copyFileExclusive: async () => {
          throw new InjectedWorkspaceRenameFailure()
        },
      }
    case "file-recheck":
      return {
        afterCopy: async (kind, source) => {
          if (kind === "file") await writeFile(source, "changed during rename\n")
        },
      }
    case "file-unlink":
      return {
        retireFile: async () => {
          throw new InjectedWorkspaceRenameFailure()
        },
      }
    case "directory-copy":
      return {
        copyDirectoryExclusive: async () => {
          throw new InjectedWorkspaceRenameFailure()
        },
      }
    case "directory-source-recheck":
      return {
        afterCopy: async (kind, source) => {
          if (kind === "directory") {
            await writeFile(join(source, "late.ts"), "late source mutation\n")
          }
        },
      }
    case "destination-manifest":
      return {
        afterCopy: async (kind, _source, destination) => {
          if (kind === "directory") {
            await writeFile(join(destination, "main.ts"), "tampered destination\n")
          }
        },
      }
    default:
      return {}
  }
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
    autoHideMenuBar: true,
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
  const workspaceService = new WorkspaceService({
    showOpenDialog: workspacePicker(window),
    trashItem: workspaceTrashItem(),
    ...workspaceRenameFailureInjection(),
  })
  const workspaceHandlers = createWorkspaceHandlers({
    service: workspaceService,
    emit: (ownerId, event) => {
      if (ownerId === window.webContents.id && !window.webContents.isDestroyed()) {
        window.webContents.send("sb:workspace:did-change", event)
      }
    },
  })
  const terminalHandlers = createTerminalHandlers(new TerminalService({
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
  }))
  const services = createServices(
    undefined,
    createAppHandlers(repository),
    createProviderHandlers({ store: providerStore }),
    workspaceHandlers,
    terminalHandlers,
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
  const dispose = (): void => {
    if (!active) return
    active = false
    removeHandlers()
    removeGuards()
    vault.clearSession()
    services.dispose()
  }

  disposeWindow = dispose
  window.once("ready-to-show", () => window.show())
  window.once("closed", () => {
    dispose()
    if (mainWindow === window) mainWindow = null
    if (disposeWindow === dispose) disposeWindow = null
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
  app.on("before-quit", () => disposeWindow?.())
  app.on("window-all-closed", () => app.quit())
  app.on("activate", () => {
    if (mainWindow === null) startApplication()
  })
  void app.whenReady().then(startApplication, failStartup)
}
