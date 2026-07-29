import { fileURLToPath } from "node:url"
import {
  app,
  BrowserWindow,
  ipcMain,
  type OnHeadersReceivedListenerDetails,
} from "electron"
import { registerIpcHandlers } from "./ipc/register-handlers.js"
import { createAppHandlers } from "./ipc/register-app-handlers.js"
import {
  createRendererTarget,
  hardenWebPreferences,
  installWebContentsGuards,
} from "./ipc/security.js"
import { createServices } from "./services/create-services.js"
import { AppRepository } from "./storage/app-repository.js"
import { JsonStore } from "./storage/json-store.js"

const preloadPath = fileURLToPath(new URL("./preload.cjs", import.meta.url))
const packagedUrl = new URL("../client/index.html", import.meta.url).href
let mainWindow: BrowserWindow | null = null
let disposeWindow: (() => void) | null = null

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
    }),
    () => new Date(),
  )
  const services = createServices(undefined, createAppHandlers(repository))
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
