import { once } from "node:events"
import { execFile } from "node:child_process"
import { promisify } from "node:util"
import { access, mkdtemp, mkdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { _electron as electron } from "@playwright/test"
import type { ElectronApplication, Page, TestInfo } from "@playwright/test"

const execFileAsync = promisify(execFile)
const projectRoot = fileURLToPath(new URL("../../..", import.meta.url))
const mainPath = join(projectRoot, "dist/electron/main.mjs")
const SENSITIVE_ENVIRONMENT_KEYS = [
  "ANTHROPIC_API_KEY",
  "AZURE_OPENAI_API_KEY",
  "GOOGLE_API_KEY",
  "OPENAI_API_KEY",
] as const

type Environment = Readonly<Record<string, string | undefined>>

export type ElectronSandbox = {
  readonly root: string
  readonly userData: string
  readonly workspace: string
  readonly trash: string
}

type LaunchOptions = {
  readonly sandbox?: ElectronSandbox
  readonly environment?: Environment
  readonly arguments?: readonly string[]
  readonly initScript?: string
  readonly prepare?: (sandbox: ElectronSandbox) => Promise<void>
}

type CloseOptions = {
  readonly removeRoot?: boolean
}

export type CleanupReceipt = {
  readonly processExited: boolean
  readonly rootRemoved: boolean | null
  readonly leakedProcessIds: readonly number[]
}

export type ElectronFixture = {
  readonly app: ElectronApplication
  readonly page: Page
  readonly root: string
  readonly userData: string
  readonly workspace: string
  readonly trash: string
  readonly errors: readonly string[]
  close(options?: CloseOptions): Promise<CleanupReceipt>
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path)
    return true
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return false
    }
    throw error
  }
}

function testSlug(testInfo: TestInfo): string {
  const value = `${testInfo.workerIndex}-${testInfo.title}`
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-|-$/gu, "")
    .slice(0, 36)
  return value.length === 0 ? "case" : value
}

export async function createElectronSandbox(
  testInfo: TestInfo,
): Promise<ElectronSandbox> {
  const root = await mkdtemp(
    join(tmpdir(), `study-builder-e2e-${testSlug(testInfo)}-`),
  )
  const sandbox = {
    root,
    userData: join(root, "user-data"),
    workspace: join(root, "workspace"),
    trash: join(root, "trash"),
  }
  await Promise.all([
    mkdir(sandbox.userData, { recursive: true }),
    mkdir(sandbox.workspace, { recursive: true }),
    mkdir(sandbox.trash, { recursive: true }),
  ])
  return sandbox
}

function testEnvironment(overrides: Environment = {}): Record<string, string> {
  const environment: Record<string, string> = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) environment[key] = value
  }
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete environment[key]
    else environment[key] = value
  }
  delete environment["ELECTRON_RENDERER_URL"]
  delete environment["ELECTRON_RUN_AS_NODE"]
  for (const key of SENSITIVE_ENVIRONMENT_KEYS) delete environment[key]
  return environment
}

function processIsAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ESRCH") {
      return false
    }
    throw error
  }
}

async function descendantProcessIds(rootPid: number): Promise<number[]> {
  if (process.platform === "win32") return []
  const { stdout } = await execFileAsync("ps", ["-Ao", "pid=,ppid="])
  const children = new Map<number, number[]>()
  for (const line of stdout.split("\n")) {
    const [pidText, parentText] = line.trim().split(/\s+/u)
    const pid = Number.parseInt(pidText ?? "", 10)
    const parent = Number.parseInt(parentText ?? "", 10)
    if (!Number.isSafeInteger(pid) || !Number.isSafeInteger(parent)) continue
    const siblings = children.get(parent) ?? []
    siblings.push(pid)
    children.set(parent, siblings)
  }
  const descendants: number[] = []
  const pending = [...(children.get(rootPid) ?? [])]
  while (pending.length > 0) {
    const pid = pending.shift()
    if (pid === undefined) break
    descendants.push(pid)
    pending.push(...(children.get(pid) ?? []))
  }
  return descendants
}

async function waitForExit(
  child: ReturnType<ElectronApplication["process"]>,
  timeoutMs: number,
): Promise<boolean> {
  if (child.exitCode !== null || child.signalCode !== null) return true
  return Promise.race([
    once(child, "exit").then(() => true),
    new Promise<false>((resolve) => setTimeout(() => resolve(false), timeoutMs)),
  ])
}

async function waitForProcessesToExit(
  processIds: readonly number[],
  timeoutMs: number,
): Promise<number[]> {
  const deadline = Date.now() + timeoutMs
  let alive = processIds.filter(processIsAlive)
  while (alive.length > 0 && Date.now() < deadline) {
    await new Promise<void>((resolve) => setTimeout(resolve, 50))
    alive = alive.filter(processIsAlive)
  }
  return alive
}

export async function launchElectron(
  testInfo: TestInfo,
  options: LaunchOptions = {},
): Promise<ElectronFixture> {
  const sandbox = options.sandbox ?? await createElectronSandbox(testInfo)
  await options.prepare?.(sandbox)
  await Promise.all([
    mkdir(sandbox.userData, { recursive: true }),
    mkdir(sandbox.workspace, { recursive: true }),
    mkdir(sandbox.trash, { recursive: true }),
  ])

  let app: ElectronApplication | undefined
  try {
    app = await electron.launch({
      args: [...(options.arguments ?? []), mainPath, `--user-data-dir=${sandbox.userData}`],
      cwd: projectRoot,
      env: testEnvironment({
        STUDY_BUILDER_TEST_WORKSPACE: sandbox.workspace,
        STUDY_BUILDER_TEST_TRASH_DIR: sandbox.trash,
        ...options.environment,
        NODE_ENV: "test",
      }),
    })
    if (options.initScript !== undefined) {
      await app.context().addInitScript(options.initScript)
    }
    const errors: string[] = []
    const child = app.process()
    child.stderr?.on("data", (chunk: Buffer) => {
      const text = chunk.toString("utf8")
      if (/\b(?:Error|Unhandled|Exception)\b/u.test(text)) errors.push(text)
    })
    const page = await app.firstWindow()
    page.on("pageerror", (error) => errors.push(error.message))
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text())
    })

    let closed = false
    return {
      app,
      page,
      root: sandbox.root,
      userData: sandbox.userData,
      workspace: sandbox.workspace,
      trash: sandbox.trash,
      errors,
      async close(closeOptions: CloseOptions = {}): Promise<CleanupReceipt> {
        if (closed) throw new Error("Electron fixture was already closed")
        closed = true
        const removeRoot = closeOptions.removeRoot ?? true
        const descendants = await descendantProcessIds(child.pid ?? -1)

        try {
          await app?.evaluate(({ app: electronApp }) => {
            setImmediate(() => electronApp.quit())
          })
        } catch {
          await app?.close()
        }

        let processExited = await waitForExit(child, 10_000)
        if (!processExited) {
          child.kill("SIGKILL")
          processExited = await waitForExit(child, 5_000)
        }
        const leakedProcessIds = await waitForProcessesToExit(descendants, 5_000)
        if (removeRoot) await rm(sandbox.root, { recursive: true, force: true })
        const rootRemoved = removeRoot ? !(await exists(sandbox.root)) : null
        return { processExited, rootRemoved, leakedProcessIds }
      },
    }
  } catch (error) {
    if (app !== undefined) {
      try {
        await app.close()
      } catch {
        // Preserve the original launch/setup error.
      }
    }
    await rm(sandbox.root, { recursive: true, force: true })
    throw error
  }
}
