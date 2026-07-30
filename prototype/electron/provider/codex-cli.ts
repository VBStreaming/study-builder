import { spawn, type ChildProcess, type ChildProcessWithoutNullStreams } from "node:child_process"
import { access, mkdir, mkdtemp, rm } from "node:fs/promises"
import { constants } from "node:fs"
import { tmpdir } from "node:os"
import { delimiter, join } from "node:path"
import { IpcContractError } from "../ipc/errors.js"
import {
  type ChatMessage,
  type ProviderFailureKind,
  type ProviderStreamEvent,
} from "./openai-compatible.js"

const MAX_PROCESS_OUTPUT = 2 * 1_024 * 1_024

export type CodexAuthStatus = {
  readonly installed: boolean
  readonly loggedIn: boolean
  readonly executablePath: string | null
  readonly version: string | null
  readonly detail: string
}

type CodexStreamOptions = {
  readonly model: string
  readonly messages: readonly ChatMessage[]
  readonly timeoutMs: number
  readonly maxBytes: number
  readonly signal?: AbortSignal
  readonly onEvent: (event: ProviderStreamEvent) => void
}

type SpawnFunction = typeof spawn

type CodexCliOptions = {
  readonly env?: NodeJS.ProcessEnv
  readonly platform?: NodeJS.Platform
  readonly spawnProcess?: SpawnFunction
  readonly runtimeDirectory?: string
}

function executableCandidates(
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
): readonly string[] {
  const names = platform === "win32" ? ["codex.exe", "codex.cmd", "codex.bat"] : ["codex"]
  const common = platform === "darwin"
    ? ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin"]
    : platform === "win32"
      ? []
      : ["/usr/local/bin", "/usr/bin", "/bin"]
  const paths = [...new Set([...(env["PATH"] ?? "").split(delimiter).filter(Boolean), ...common])]
  return paths.flatMap((directory) => names.map((name) => join(directory, name)))
}

async function findCodex(
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
): Promise<string | null> {
  for (const candidate of executableCandidates(platform, env)) {
    try {
      await access(candidate, platform === "win32" ? constants.F_OK : constants.X_OK)
      return candidate
    } catch {
      // Continue searching the fixed PATH candidates.
    }
  }
  return null
}

function boundedAppend(current: string, chunk: Buffer, maximum = MAX_PROCESS_OUTPUT): string {
  const next = Buffer.concat([Buffer.from(current, "utf8"), chunk])
  return next.subarray(0, maximum).toString("utf8")
}

function firstLine(value: string): string | null {
  return value.split(/\r?\n/u).map((line) => line.trim()).find(Boolean) ?? null
}

function runCaptured(
  spawnProcess: SpawnFunction,
  executable: string,
  args: readonly string[],
  env: NodeJS.ProcessEnv,
  timeoutMs: number,
): Promise<{ readonly code: number | null; readonly output: string }> {
  return new Promise((resolve) => {
    const child = spawnProcess(executable, [...args], {
      env: { ...env, NO_COLOR: "1", TERM: "dumb" },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    })
    let output = ""
    let settled = false
    const finish = (code: number | null): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({ code, output: output.trim() })
    }
    child.stdout.on("data", (chunk: Buffer) => { output = boundedAppend(output, chunk, 64 * 1_024) })
    child.stderr.on("data", (chunk: Buffer) => { output = boundedAppend(output, chunk, 64 * 1_024) })
    child.once("error", () => finish(null))
    child.once("close", (code) => finish(code))
    const timer = setTimeout(() => {
      child.kill("SIGKILL")
      finish(null)
    }, timeoutMs)
  })
}

function promptFor(messages: readonly ChatMessage[]): string {
  return [
    "You are answering inside Study Builder.",
    "Use only the context supplied below. Do not inspect the filesystem, environment variables, credentials, or unrelated project files.",
    "Return a concise answer and include a fenced replacement block only when the user explicitly asks for a code change.",
    "",
    ...messages.map((message) => `${message.role.toUpperCase()}:\n${message.content}`),
  ].join("\n\n")
}

function jsonText(value: unknown): string | null {
  if (typeof value !== "object" || value === null) return null
  const event = value as Readonly<Record<string, unknown>>
  const item = event["item"]
  if (typeof item === "object" && item !== null) {
    const itemRecord = item as Readonly<Record<string, unknown>>
    if (itemRecord["type"] === "agent_message" && typeof itemRecord["text"] === "string") {
      return itemRecord["text"]
    }
  }
  if (event["type"] === "agent_message" && typeof event["text"] === "string") {
    return event["text"]
  }
  return null
}

function failureFrom(output: string): ProviderFailureKind {
  return /login|auth|credential|unauthorized/iu.test(output) ? "auth" : "protocol"
}

export class CodexCliService {
  private readonly env: NodeJS.ProcessEnv
  private readonly platform: NodeJS.Platform
  private readonly spawnProcess: SpawnFunction
  private readonly runtimeDirectory: string
  private loginProcess: ChildProcess | null = null

  constructor(options: CodexCliOptions = {}) {
    this.env = options.env ?? process.env
    this.platform = options.platform ?? process.platform
    this.spawnProcess = options.spawnProcess ?? spawn
    this.runtimeDirectory = options.runtimeDirectory ?? join(tmpdir(), "study-builder-codex")
  }

  async authStatus(): Promise<CodexAuthStatus> {
    const executable = await findCodex(this.platform, this.env)
    if (executable === null) {
      return {
        installed: false,
        loggedIn: false,
        executablePath: null,
        version: null,
        detail: "Codex CLI를 찾지 못했습니다.",
      }
    }
    const [version, status] = await Promise.all([
      runCaptured(this.spawnProcess, executable, ["--version"], this.env, 5_000),
      runCaptured(this.spawnProcess, executable, ["login", "status"], this.env, 10_000),
    ])
    const loggedIn = status.code === 0 && !/not logged|logged out|unauthenticated/iu.test(status.output)
    return {
      installed: true,
      loggedIn,
      executablePath: executable,
      version: firstLine(version.output),
      detail: loggedIn
        ? status.output || "Codex CLI 로그인 상태를 확인했습니다."
        : status.output || "Codex CLI 로그인이 필요합니다.",
    }
  }

  async login(confirmed: true): Promise<{ readonly started: true }> {
    if (confirmed !== true) throw new IpcContractError("INVALID_INPUT")
    if (this.loginProcess !== null) throw new IpcContractError("CONFLICT")
    const executable = await findCodex(this.platform, this.env)
    if (executable === null) throw new IpcContractError("UNAVAILABLE")
    const child = this.spawnProcess(executable, ["login"], {
      env: { ...this.env, NO_COLOR: "1" },
      stdio: "ignore",
      windowsHide: false,
    })
    this.loginProcess = child
    const clear = (): void => {
      if (this.loginProcess === child) this.loginProcess = null
    }
    child.once("error", clear)
    child.once("close", clear)
    return { started: true }
  }

  async stream(options: CodexStreamOptions): Promise<void> {
    const executable = await findCodex(this.platform, this.env)
    if (executable === null) {
      options.onEvent({ kind: "error", failureKind: "auth" })
      return
    }
    await mkdir(this.runtimeDirectory, { recursive: true, mode: 0o700 })
    const workingDirectory = await mkdtemp(join(this.runtimeDirectory, "run-"))
    const args = [
      "exec",
      "--json",
      "--ephemeral",
      "--sandbox",
      "read-only",
      "--skip-git-repo-check",
      ...(options.model.trim() === "" ? [] : ["--model", options.model.trim()]),
      "-",
    ]
    let terminal = false
    let timedOut = false
    let outputBytes = 0
    let stderr = ""
    let lineBuffer = ""
    const emitTerminal = (
      event: Extract<ProviderStreamEvent, { readonly kind: "done" | "cancelled" | "error" }>,
    ): void => {
      if (terminal) return
      terminal = true
      options.onEvent(event)
    }
    let child: ChildProcessWithoutNullStreams | null = null
    const cancel = (): void => {
      child?.kill("SIGTERM")
    }
    options.signal?.addEventListener("abort", cancel, { once: true })
    try {
      child = this.spawnProcess(executable, args, {
        cwd: workingDirectory,
        env: { ...this.env, NO_COLOR: "1", TERM: "dumb" },
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true,
      })
      child.stdin.on("error", () => {
        // The CLI can close stdin before the approved prompt finishes writing.
        // Its process exit is classified by the close handler below.
      })
      if (options.signal?.aborted) child.kill("SIGTERM")
      const timeout = setTimeout(() => {
        timedOut = true
        child?.kill("SIGKILL")
      }, options.timeoutMs)
      const completion = new Promise<void>((resolve) => {
        child?.stdout.on("data", (chunk: Buffer) => {
          outputBytes += chunk.length
          if (outputBytes > options.maxBytes) {
            child?.kill("SIGKILL")
            emitTerminal({ kind: "error", failureKind: "protocol" })
            return
          }
          lineBuffer += chunk.toString("utf8")
          const lines = lineBuffer.split(/\r?\n/u)
          lineBuffer = lines.pop() ?? ""
          for (const line of lines) {
            if (line.trim() === "") continue
            try {
              const parsed = JSON.parse(line)
              const text = jsonText(parsed)
              if (text !== null && text !== "") options.onEvent({ kind: "chunk", text })
            } catch {
              child?.kill("SIGKILL")
              emitTerminal({ kind: "error", failureKind: "protocol" })
            }
          }
        })
        child?.stderr.on("data", (chunk: Buffer) => { stderr = boundedAppend(stderr, chunk) })
        child?.stdin.on("error", (error: NodeJS.ErrnoException) => {
          if (error.code === "EPIPE") return
          child?.kill("SIGKILL")
          emitTerminal({ kind: "error", failureKind: "protocol" })
        })
        child?.once("error", () => {
          clearTimeout(timeout)
          emitTerminal({ kind: "error", failureKind: "network" })
          resolve()
        })
        child?.once("close", (code, signal) => {
          clearTimeout(timeout)
          if (terminal) {
            resolve()
            return
          }
          if (options.signal?.aborted || signal === "SIGTERM") {
            emitTerminal({ kind: "cancelled" })
          } else if (timedOut) {
            emitTerminal({ kind: "error", failureKind: "timeout" })
          } else if (code === 0) {
            if (lineBuffer.trim() !== "") {
              try {
                const text = jsonText(JSON.parse(lineBuffer))
                if (text !== null && text !== "") options.onEvent({ kind: "chunk", text })
              } catch {
                emitTerminal({ kind: "error", failureKind: "protocol" })
                resolve()
                return
              }
            }
            emitTerminal({ kind: "done" })
          } else {
            emitTerminal({ kind: "error", failureKind: failureFrom(stderr) })
          }
          resolve()
        })
      })
      child.stdin.end(promptFor(options.messages))
      await completion
    } finally {
      options.signal?.removeEventListener("abort", cancel)
      await rm(workingDirectory, { recursive: true, force: true })
    }
  }

  dispose(): void {
    this.loginProcess?.kill("SIGTERM")
    this.loginProcess = null
  }
}
