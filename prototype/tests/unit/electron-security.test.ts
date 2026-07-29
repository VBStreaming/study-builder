import { describe, expect, it, vi } from "vitest"
import {
  createRendererTarget,
  hardenWebPreferences,
  installWebContentsGuards,
  isTrustedIpcSender,
} from "../../electron/ipc/security.js"

describe("Electron security boundary", () => {
  it("uses the fixed hardened BrowserWindow preferences", () => {
    // Given: the preload emitted beside the main process.
    const preload = "/app/dist/electron/preload.cjs"

    // When: BrowserWindow preferences are created.
    const preferences = hardenWebPreferences(preload)

    // Then: renderer privileges cannot be relaxed.
    expect(preferences).toEqual({
      preload,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
    })
  })

  it("accepts only the controlled loopback development URL", () => {
    // Given: controlled and attacker-controlled renderer URLs.
    const valid = "http://127.0.0.1:5173"
    const invalid = [
      "https://127.0.0.1:5173/",
      "http://localhost:5173/",
      "http://127.0.0.1:5174/",
      "http://127.0.0.1:5173/other",
      "http://user@127.0.0.1:5173/",
      "https://example.com/",
    ]

    // When: each URL crosses the main-process boundary.
    const accepted = createRendererTarget(valid, "file:///app/dist/client/index.html")

    // Then: only the exact loopback Vite origin is accepted.
    expect(accepted).toEqual({
      kind: "development",
      url: `${valid}/`,
      origin: valid,
    })
    for (const candidate of invalid) {
      expect(() =>
        createRendererTarget(candidate, "file:///app/dist/client/index.html"),
      ).toThrow()
    }
  })

  it("rejects subframes, other web contents, and unexpected origins", () => {
    // Given: one expected main frame and owner web contents.
    const mainFrame = { url: "http://127.0.0.1:5173/" }
    const sender = { id: 7, mainFrame }
    const target = createRendererTarget(
      "http://127.0.0.1:5173/",
      "file:///app/dist/client/index.html",
    )

    // When: sender identity, frame identity, or origin changes.
    const trusted = isTrustedIpcSender({ sender, senderFrame: mainFrame }, 7, target)
    const subframe = isTrustedIpcSender(
      { sender, senderFrame: { url: mainFrame.url } },
      7,
      target,
    )
    const otherContents = isTrustedIpcSender({ sender, senderFrame: mainFrame }, 8, target)
    mainFrame.url = "https://example.com/"
    const otherOrigin = isTrustedIpcSender({ sender, senderFrame: mainFrame }, 7, target)
    mainFrame.url = "not a URL"
    const malformedOrigin = isTrustedIpcSender(
      { sender, senderFrame: mainFrame },
      7,
      target,
    )

    // Then: only the exact owner main frame at the expected location is trusted.
    expect([trusted, subframe, otherContents, otherOrigin, malformedOrigin]).toEqual([
      true,
      false,
      false,
      false,
      false,
    ])
  })

  it("denies popups, navigation, and downloads and removes every listener", () => {
    // Given: a window-like web contents with observable listeners.
    const listeners = new Map<string, (event: {
      readonly url: string
      preventDefault(): void
    }) => void>()
    const sessionListeners = new Map<
      string,
      (event: { preventDefault(): void }) => void
    >()
    const setWindowOpenHandler = vi.fn()
    const bindings = {
      onWillNavigate: (listener: (event: {
        readonly url: string
        preventDefault(): void
      }) => void): void => {
        listeners.set("will-navigate", listener)
      },
      removeWillNavigate: (): void => {
        listeners.delete("will-navigate")
      },
      setWindowOpenHandler,
      onWillDownload: (listener: (event: { preventDefault(): void }) => void): void => {
        sessionListeners.set("will-download", listener)
      },
      removeWillDownload: (): void => {
        sessionListeners.delete("will-download")
      },
      setCspHandler: vi.fn(),
    }
    const target = createRendererTarget(
      undefined,
      "file:///app/dist/client/index.html",
    )
    const dispose = installWebContentsGuards(bindings, target)
    const preventNavigation = vi.fn()
    const preventDownload = vi.fn()

    // When: attacker-controlled popup, navigation, and download are attempted.
    const popupDecision = setWindowOpenHandler.mock.calls[0]?.[0]({
      url: "https://example.com/",
    })
    const cspHandler = bindings.setCspHandler.mock.calls[0]?.[0]
    const responseHeaders =
      typeof cspHandler === "function" ? cspHandler({}) : {}
    listeners.get("will-navigate")?.(
      { preventDefault: preventNavigation, url: "https://example.com/" },
    )
    sessionListeners.get("will-download")?.({ preventDefault: preventDownload })
    dispose()
    dispose()

    // Then: all attempts are denied and cleanup is idempotent.
    expect(popupDecision).toEqual({ action: "deny" })
    expect(responseHeaders["Content-Security-Policy"]).toEqual([
      "default-src 'self'; base-uri 'none'; object-src 'none'; frame-src 'none'; form-action 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'",
    ])
    expect(preventNavigation).toHaveBeenCalledOnce()
    expect(preventDownload).toHaveBeenCalledOnce()
    expect(listeners.size).toBe(0)
    expect(sessionListeners.size).toBe(0)
  })
})
