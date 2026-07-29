import { useCallback, useEffect, useRef } from "react"

const environmentEvents = {
  empty: "RESET_ENVIRONMENT",
  detected: "DETECT_ENVIRONMENT",
  preparing: "PREPARE_ENVIRONMENT",
  ready: "ENVIRONMENT_READY",
  error: "ENVIRONMENT_ERROR",
}

export function useCommittedEnvironmentTransition(environment, onLearningEvent) {
  const environmentRef = useRef(environment)
  const pendingRef = useRef(null)
  environmentRef.current = environment

  useEffect(() => {
    const pending = pendingRef.current
    if (pending?.environment === environment) pending.finish(true)
  }, [environment])

  useEffect(() => () => pendingRef.current?.finish(false), [])

  return useCallback((nextEnvironment, signal) => {
    if (signal.aborted) return Promise.resolve(false)
    const event = { type: environmentEvents[nextEnvironment] }
    if (environmentRef.current === nextEnvironment) {
      return Promise.resolve(onLearningEvent(event).ok)
    }

    return new Promise((resolve) => {
      pendingRef.current?.finish(false)
      let active = true
      const finish = (committed) => {
        if (!active) return
        active = false
        signal.removeEventListener("abort", abort)
        if (pendingRef.current?.finish === finish) pendingRef.current = null
        resolve(committed)
      }
      const abort = () => finish(false)
      pendingRef.current = {
        environment: nextEnvironment,
        finish,
      }
      signal.addEventListener("abort", abort, { once: true })
      const result = onLearningEvent(event)
      if (!result.ok) finish(false)
    })
  }, [onLearningEvent])
}
