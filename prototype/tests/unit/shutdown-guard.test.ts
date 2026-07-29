import { describe, expect, it, vi } from "vitest"
import { installShutdownGuard } from "../../electron/lifecycle/shutdown-guard.js"

type EventListener = (event: { readonly preventDefault: () => void }) => void

function deferredBoolean(): {
  readonly promise: Promise<boolean>
  readonly resolve: (value: boolean) => void
} {
  let resolvePromise: (value: boolean) => void = () => {}
  const promise = new Promise<boolean>((resolve) => {
    resolvePromise = resolve
  })
  return { promise, resolve: resolvePromise }
}

function guardFixture(dispose: () => Promise<boolean>) {
  let beforeQuit: EventListener = () => {}
  let windowClose: EventListener = () => {}
  const quitApp = vi.fn()
  const closeWindow = vi.fn()
  const reportFailure = vi.fn()
  const remove = installShutdownGuard({
    onBeforeQuit: (listener) => {
      beforeQuit = listener
    },
    removeBeforeQuit: () => {},
    onWindowClose: (listener) => {
      windowClose = listener
    },
    removeWindowClose: () => {},
    quitApp,
    closeWindow,
    dispose,
    reportFailure,
  })
  return {
    beforeQuit: (event: { readonly preventDefault: () => void }) => beforeQuit(event),
    windowClose: (event: { readonly preventDefault: () => void }) => windowClose(event),
    quitApp,
    closeWindow,
    reportFailure,
    remove,
  }
}

describe("shutdown guard", () => {
  it("prevents window close until terminal cleanup succeeds", async () => {
    // Given: window cleanup is pending on a tracked terminal process.
    const cleanup = deferredBoolean()
    const fixture = guardFixture(() => cleanup.promise)
    const event = { preventDefault: vi.fn() }

    // When: the window requests close before cleanup resolves.
    fixture.windowClose(event)

    // Then: close is prevented until the successful cleanup result.
    expect(event.preventDefault).toHaveBeenCalledOnce()
    expect(fixture.closeWindow).not.toHaveBeenCalled()
    cleanup.resolve(true)
    await cleanup.promise
    await Promise.resolve()
    expect(fixture.closeWindow).toHaveBeenCalledOnce()
  })

  it("prevents app quit until terminal cleanup succeeds", async () => {
    // Given: application cleanup is pending on a tracked terminal process.
    const cleanup = deferredBoolean()
    const fixture = guardFixture(() => cleanup.promise)
    const event = { preventDefault: vi.fn() }

    // When: Electron requests quit before cleanup resolves.
    fixture.beforeQuit(event)

    // Then: quit is prevented until the successful cleanup result.
    expect(event.preventDefault).toHaveBeenCalledOnce()
    expect(fixture.quitApp).not.toHaveBeenCalled()
    cleanup.resolve(true)
    await cleanup.promise
    await Promise.resolve()
    expect(fixture.quitApp).toHaveBeenCalledOnce()
  })

  it("keeps shutdown blocked and reports a cleanup failure", async () => {
    // Given: bounded terminal cleanup cannot stop a live process.
    const fixture = guardFixture(async () => false)
    const event = { preventDefault: vi.fn() }

    // When: the application requests quit.
    fixture.beforeQuit(event)
    await Promise.resolve()
    await Promise.resolve()

    // Then: Electron does not claim a clean quit and reports the failure.
    expect(event.preventDefault).toHaveBeenCalledOnce()
    expect(fixture.quitApp).not.toHaveBeenCalled()
    expect(fixture.reportFailure).toHaveBeenCalledOnce()
  })
})
