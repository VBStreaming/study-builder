import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { IpcContractError } from "./errors.js"

export type RendererTarget =
  | { readonly kind: "development"; readonly url: string; readonly origin: string }
  | { readonly kind: "file"; readonly url: string; readonly path: string }

type FrameLike = { url: string }
type SenderLike = { readonly id: number; readonly mainFrame: FrameLike }
type IpcEventLike = {
  readonly sender: SenderLike
  readonly senderFrame: FrameLike | null
}
type Preventable = { preventDefault(): void }
type NavigationEvent = Preventable & { readonly url: string }
type Headers = Readonly<Record<string, string[]>>
type GuardBindings = {
  readonly onWillNavigate: (listener: (event: NavigationEvent) => void) => void
  readonly removeWillNavigate: (listener: (event: NavigationEvent) => void) => void
  readonly setWindowOpenHandler: (
    handler: (details: { readonly url: string }) => { readonly action: "deny" },
  ) => void
  readonly onWillDownload: (listener: (event: Preventable) => void) => void
  readonly removeWillDownload: (listener: (event: Preventable) => void) => void
  readonly setCspHandler: (
    handler:
      | ((details: { readonly responseHeaders?: Headers }) => Headers)
      | null,
  ) => void
}

const DEVELOPMENT_URL = "http://127.0.0.1:5173/" as const
const DEVELOPMENT_ORIGIN = DEVELOPMENT_URL.slice(0, -1)
const PACKAGED_CSP =
  "default-src 'self'; base-uri 'none'; object-src 'none'; frame-src 'none'; form-action 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'"
const DEVELOPMENT_CSP =
  `${PACKAGED_CSP.replace("script-src 'self'", "script-src 'self' 'sha256-Z2/iFzh9VMlVkEOar1f/oSHWwQk3ve1qk/C2WdsC4Xk='")} http://127.0.0.1:5173 ws://127.0.0.1:5173`

export function hardenWebPreferences(preload: string): {
  readonly preload: string
  readonly contextIsolation: true
  readonly nodeIntegration: false
  readonly sandbox: true
  readonly webSecurity: true
} {
  return {
    preload,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    webSecurity: true,
  }
}

export function createRendererTarget(
  developmentUrl: string | undefined,
  packagedUrl: string,
): RendererTarget {
  if (developmentUrl !== undefined) {
    if (
      developmentUrl !== DEVELOPMENT_URL &&
      developmentUrl !== DEVELOPMENT_ORIGIN
    ) {
      throw new IpcContractError(
        "PERMISSION_DENIED",
        "Unexpected development renderer URL",
      )
    }
    return {
      kind: "development",
      url: DEVELOPMENT_URL,
      origin: DEVELOPMENT_ORIGIN,
    }
  }

  const parsed = parseUrl(packagedUrl)
  if (
    parsed.protocol !== "file:" ||
    parsed.host !== "" ||
    parsed.username !== "" ||
    parsed.password !== "" ||
    parsed.search !== "" ||
    parsed.hash !== ""
  ) {
    throw new IpcContractError("PERMISSION_DENIED", "Invalid packaged renderer URL")
  }
  return {
    kind: "file",
    url: parsed.href,
    path: canonicalFilePath(parsed),
  }
}

function canonicalFilePath(url: URL): string {
  try {
    return resolve(fileURLToPath(url))
  } catch (error) {
    if (error instanceof TypeError) {
      throw new IpcContractError("PERMISSION_DENIED", "Invalid file renderer URL", {
        cause: error,
      })
    }
    throw error
  }
}

function parseUrl(value: string): URL {
  try {
    return new URL(value)
  } catch (error) {
    if (error instanceof TypeError) {
      throw new IpcContractError("PERMISSION_DENIED", "Invalid renderer URL", {
        cause: error,
      })
    }
    throw error
  }
}

function matchesTarget(value: string, target: RendererTarget): boolean {
  try {
    const parsed = parseUrl(value)
    if (target.kind === "development") {
      return (
        parsed.origin === target.origin &&
        parsed.pathname === "/" &&
        parsed.search === ""
      )
    }
    parsed.hash = ""
    return (
      parsed.protocol === "file:" &&
      parsed.host === "" &&
      parsed.search === "" &&
      parsed.href === target.url &&
      canonicalFilePath(parsed) === target.path
    )
  } catch (error) {
    if (error instanceof IpcContractError) return false
    throw error
  }
}

export function isTrustedIpcSender(
  event: IpcEventLike,
  ownerId: number,
  target: RendererTarget,
): boolean {
  return (
    event.sender.id === ownerId &&
    event.senderFrame !== null &&
    event.senderFrame === event.sender.mainFrame &&
    matchesTarget(event.senderFrame.url, target)
  )
}

export function installWebContentsGuards(
  bindings: GuardBindings,
  target: RendererTarget,
): () => void {
  const onNavigate = (event: NavigationEvent): void => {
    if (!matchesTarget(event.url, target)) event.preventDefault()
  }
  const onDownload = (event: Preventable): void => event.preventDefault()
  const csp = target.kind === "development" ? DEVELOPMENT_CSP : PACKAGED_CSP
  let active = true

  bindings.onWillNavigate(onNavigate)
  bindings.setWindowOpenHandler(() => ({ action: "deny" }))
  bindings.onWillDownload(onDownload)
  bindings.setCspHandler(({ responseHeaders = {} }) => ({
    ...responseHeaders,
    "Content-Security-Policy": [csp],
  }))

  return (): void => {
    if (!active) return
    active = false
    bindings.removeWillNavigate(onNavigate)
    bindings.removeWillDownload(onDownload)
    bindings.setCspHandler(null)
  }
}
