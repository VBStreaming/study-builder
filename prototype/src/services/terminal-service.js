export class TerminalServiceError extends Error {
  constructor(error) {
    super(error.message)
    this.name = "TerminalServiceError"
    this.code = error.code
    this.retryable = error.retryable
  }
}

function api() {
  if (window.studyBuilder === undefined) {
    throw new TerminalServiceError({
      code: "UNAVAILABLE",
      message: "데스크톱 앱에서만 터미널을 실행할 수 있습니다.",
      retryable: false,
    })
  }
  return window.studyBuilder.terminal
}

function unwrap(result) {
  if (result.ok) return result.value
  throw new TerminalServiceError(result.error)
}

export function appendTerminalTail(current, chunk) {
  const bytes = new TextEncoder().encode(current + chunk)
  if (bytes.byteLength <= 1024 * 1024) {
    return { output: current + chunk, truncated: false }
  }
  let start = bytes.byteLength - 1024 * 1024
  while (start < bytes.byteLength && (bytes[start] & 0b1100_0000) === 0b1000_0000) {
    start += 1
  }
  return {
    output: new TextDecoder().decode(bytes.slice(start)),
    truncated: true,
  }
}

export const terminalService = {
  approve: async (command) => unwrap(await api().approve(command)),
  start: async (approvalToken) =>
    unwrap(await api().start({ approvalToken, cols: 120, rows: 30 })),
  resize: async (sessionId, cols, rows) =>
    unwrap(await api().resize({ sessionId, cols, rows })),
  cancel: async (sessionId) => unwrap(await api().cancel({ sessionId })),
  onData: (listener) => window.studyBuilder?.terminal.onData(listener) ?? (() => {}),
  onExit: (listener) => window.studyBuilder?.terminal.onExit(listener) ?? (() => {}),
}
