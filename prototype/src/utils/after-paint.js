export function afterNextPaint(signal) {
  return new Promise((resolve) => {
    let frameId = null
    let settled = false

    const finish = (painted) => {
      if (settled) return
      settled = true
      signal.removeEventListener("abort", abort)
      resolve(painted)
    }
    const abort = () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId)
      finish(false)
    }

    if (signal.aborted) {
      finish(false)
      return
    }
    signal.addEventListener("abort", abort, { once: true })
    frameId = window.requestAnimationFrame(() => {
      frameId = window.requestAnimationFrame(() => finish(!signal.aborted))
    })
  })
}
