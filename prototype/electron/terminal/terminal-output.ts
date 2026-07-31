const MAX_CHUNK_BYTES = 64 * 1_024
const ENV_KEYS = [
  "PATH",
  "HOME",
  "TMPDIR",
  "LANG",
  "LC_ALL",
  "JAVA_HOME",
  "SHELL",
  "USER",
  "LOGNAME",
  "COMSPEC",
] as const

export function reducedTerminalEnvironment(
  source: NodeJS.ProcessEnv,
): Record<string, string> {
  const environment: Record<string, string> = {}
  for (const key of ENV_KEYS) {
    const value = source[key]
    if (value !== undefined) environment[key] = value
  }
  environment["TERM"] = "xterm-256color"
  environment["COLORTERM"] = "truecolor"
  environment["TERM_PROGRAM"] = "Study Builder"
  return environment
}

export function utf8Tail(value: string, maxBytes: number): string {
  const bytes = Buffer.from(value)
  if (bytes.byteLength <= maxBytes) return value
  let start = bytes.byteLength - maxBytes
  while (start < bytes.byteLength) {
    const byte = bytes[start]
    if (byte === undefined || (byte & 0b1100_0000) !== 0b1000_0000) break
    start += 1
  }
  return bytes.subarray(start).toString("utf8")
}

export function terminalChunks(value: string): readonly string[] {
  const bytes = Buffer.from(value)
  const result: string[] = []
  let offset = 0
  while (offset < bytes.byteLength) {
    let end = Math.min(offset + MAX_CHUNK_BYTES, bytes.byteLength)
    while (end < bytes.byteLength) {
      const byte = bytes[end]
      if (byte === undefined || (byte & 0b1100_0000) !== 0b1000_0000) break
      end -= 1
    }
    result.push(bytes.subarray(offset, end).toString("utf8"))
    offset = end
  }
  return result
}
