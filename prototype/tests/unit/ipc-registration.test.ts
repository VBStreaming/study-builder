import { createRequire } from "node:module"
import { describe, expect, it, vi } from "vitest"
import { createServices } from "../../electron/services/create-services.js"
import { registerIpcHandlers } from "../../electron/ipc/register-handlers.js"
import { createRendererTarget } from "../../electron/ipc/security.js"

type ContractRow = {
  readonly member: string
  readonly channel: string
  readonly kind: "invoke" | "event"
}
type ContractModule = { readonly IPC_CONTRACTS: readonly ContractRow[] }
type InvokeHandler = (
  event: {
    readonly sender: { readonly id: number; readonly mainFrame: { url: string } }
    readonly senderFrame: { url: string } | null
  },
  input?: unknown,
) => Promise<unknown>

const Contracts: ContractModule = createRequire(import.meta.url)(
  "../../electron/ipc/contracts.cts",
)

describe("IPC handler registration", () => {
  it("registers and removes exactly the fixed invoke channels", () => {
    // Given: an empty IPC registrar and the Task 4 contract.
    const handlers = new Map<string, InvokeHandler>()
    const removed: string[] = []
    const ipcMain = {
      handle(channel: string, handler: InvokeHandler): void {
        handlers.set(channel, handler)
      },
      removeHandler(channel: string): void {
        removed.push(channel)
        handlers.delete(channel)
      },
    }

    // When: handlers are registered and disposed twice.
    const dispose = registerIpcHandlers({
      ipcMain,
      ownerId: 11,
      target: createRendererTarget(undefined, "file:///app/dist/client/index.html"),
      services: createServices().handlers,
    })
    dispose()
    dispose()

    // Then: every fixed invoke channel is registered and removed once.
    const expected = Contracts.IPC_CONTRACTS
      .filter(({ kind }) => kind === "invoke")
      .map(({ channel }) => channel)
    expect(removed).toEqual(expected)
    expect(handlers.size).toBe(0)
  })

  it("rejects untrusted senders before calling a service", async () => {
    // Given: a registered handler and a service spy.
    const handlers = new Map<string, InvokeHandler>()
    const unavailable = vi.fn(async () => {
      throw new Error("service should not run")
    })
    const services = createServices(unavailable)
    registerIpcHandlers({
      ipcMain: {
        handle: (channel, handler) => handlers.set(channel, handler),
        removeHandler: () => undefined,
      },
      ownerId: 11,
      target: createRendererTarget(undefined, "file:///app/dist/client/index.html"),
      services: services.handlers,
    })
    const mainFrame = { url: "https://example.com/" }

    // When: an unexpected origin invokes a fixed channel.
    const result = await handlers.get("sb:app-state:get")?.({
      sender: { id: 11, mainFrame },
      senderFrame: mainFrame,
    })

    // Then: the call is rejected with a normalized public result.
    expect(result).toEqual({
      ok: false,
      error: {
        code: "PERMISSION_DENIED",
        message: "허용되지 않은 작업입니다.",
        retryable: false,
      },
    })
    expect(unavailable).not.toHaveBeenCalled()
  })

  it("rejects a subframe before calling a service", async () => {
    // Given: a registered handler with a same-origin main frame and subframe.
    const handlers = new Map<string, InvokeHandler>()
    const unavailable = vi.fn(async () => {
      throw new Error("service should not run")
    })
    registerIpcHandlers({
      ipcMain: {
        handle: (channel, handler) => handlers.set(channel, handler),
        removeHandler: () => undefined,
      },
      ownerId: 11,
      target: createRendererTarget(undefined, "file:///app/dist/client/index.html"),
      services: createServices(unavailable).handlers,
    })
    const mainFrame = { url: "file:///app/dist/client/index.html" }

    // When: a subframe invokes a fixed channel.
    const result = await handlers.get("sb:app-state:get")?.({
      sender: { id: 11, mainFrame },
      senderFrame: { url: mainFrame.url },
    })

    // Then: IPC returns a public denial without reaching the service.
    expect(result).toEqual({
      ok: false,
      error: {
        code: "PERMISSION_DENIED",
        message: "허용되지 않은 작업입니다.",
        retryable: false,
      },
    })
    expect(unavailable).not.toHaveBeenCalled()
  })

  it("validates payloads and normalizes service failures", async () => {
    // Given: trusted sender registration with a throwing service.
    const handlers = new Map<string, InvokeHandler>()
    const throwing = vi.fn(async () => {
      throw new Error("private path /Users/test/secret")
    })
    registerIpcHandlers({
      ipcMain: {
        handle: (channel, handler) => handlers.set(channel, handler),
        removeHandler: () => undefined,
      },
      ownerId: 11,
      target: createRendererTarget(undefined, "file:///app/dist/client/index.html"),
      services: createServices(throwing).handlers,
    })
    const mainFrame = { url: "file:///app/dist/client/index.html" }
    const event = { sender: { id: 11, mainFrame }, senderFrame: mainFrame }

    // When: invalid input and an unexpected service error cross IPC.
    const invalid = await handlers.get("sb:file:read")?.(event, {
      relativePath: "../secret",
    })
    const normalized = await handlers.get("sb:app-state:get")?.(event)

    // Then: both return fixed public errors without raw details.
    expect(invalid).toEqual({
      ok: false,
      error: {
        code: "PERMISSION_DENIED",
        message: "허용되지 않은 작업입니다.",
        retryable: false,
      },
    })
    expect(normalized).toEqual({
      ok: false,
      error: {
        code: "UNAVAILABLE",
        message: "이 기능을 사용할 수 없습니다.",
        retryable: false,
      },
    })
  })
})
