import { IpcContractError } from "../ipc/errors.js"

export class SseParser {
  private readonly decoder = new TextDecoder()
  private text = ""
  private data: string[] = []
  private bytes = 0

  constructor(private readonly maxBytes: number) {}

  push(chunk: Uint8Array): readonly string[] {
    this.bytes += chunk.byteLength
    if (this.bytes > this.maxBytes) {
      throw new IpcContractError("PROVIDER_ERROR", "oversized-provider-stream")
    }
    this.text += this.decoder.decode(chunk, { stream: true })
    return this.consume(false)
  }

  finish(): readonly string[] {
    this.text += this.decoder.decode()
    return this.consume(true)
  }

  private consume(flush: boolean): readonly string[] {
    const output: string[] = []
    let newline = this.text.indexOf("\n")
    while (newline >= 0) {
      const rawLine = this.text.slice(0, newline)
      this.text = this.text.slice(newline + 1)
      const value = this.line(rawLine.endsWith("\r") ? rawLine.slice(0, -1) : rawLine)
      if (value !== null) output.push(value)
      newline = this.text.indexOf("\n")
    }
    if (flush && this.text.length > 0) {
      const value = this.line(this.text)
      this.text = ""
      if (value !== null) output.push(value)
    }
    if (flush && this.data.length > 0) {
      output.push(this.data.join("\n"))
      this.data = []
    }
    return output
  }

  private line(value: string): string | null {
    if (value === "") {
      if (this.data.length === 0) return null
      const event = this.data.join("\n")
      this.data = []
      return event
    }
    if (value.startsWith(":")) return null
    const separator = value.indexOf(":")
    const field = separator < 0 ? value : value.slice(0, separator)
    if (field !== "data") return null
    const raw = separator < 0 ? "" : value.slice(separator + 1)
    this.data.push(raw.startsWith(" ") ? raw.slice(1) : raw)
    return null
  }
}
