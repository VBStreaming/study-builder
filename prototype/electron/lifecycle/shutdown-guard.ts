type PreventableEvent = {
  readonly preventDefault: () => void
}

type ShutdownGuardOptions = {
  readonly onBeforeQuit: (listener: (event: PreventableEvent) => void) => void
  readonly removeBeforeQuit: (listener: (event: PreventableEvent) => void) => void
  readonly onWindowClose: (listener: (event: PreventableEvent) => void) => void
  readonly removeWindowClose: (listener: (event: PreventableEvent) => void) => void
  readonly quitApp: () => void
  readonly closeWindow: () => void
  readonly dispose: () => Promise<boolean>
  readonly reportFailure: () => void
}

export function installShutdownGuard(options: ShutdownGuardOptions): () => void {
  let approved = false
  let cleanup: Promise<void> | null = null

  const request = (event: PreventableEvent, resume: () => void): void => {
    if (approved) return
    event.preventDefault()
    if (cleanup !== null) return
    cleanup = options.dispose().then(
      (cleaned) => {
        cleanup = null
        if (!cleaned) {
          options.reportFailure()
          return
        }
        approved = true
        resume()
      },
      (error: unknown) => {
        cleanup = null
        if (error instanceof Error) {
          options.reportFailure()
          return
        }
        throw error
      },
    )
  }
  const beforeQuit = (event: PreventableEvent): void =>
    request(event, options.quitApp)
  const windowClose = (event: PreventableEvent): void =>
    request(event, options.closeWindow)

  options.onBeforeQuit(beforeQuit)
  options.onWindowClose(windowClose)
  return () => {
    options.removeBeforeQuit(beforeQuit)
    options.removeWindowClose(windowClose)
  }
}
