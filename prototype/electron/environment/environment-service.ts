import { access, stat } from "node:fs/promises"
import { delimiter, join } from "node:path"
import { spawn } from "node:child_process"
import { constants } from "node:fs"
import { readWorkspaceTemplateMarker } from "../workspace/workspace-template.js"
import type { IpcResult } from "../ipc/errors.js"

export type EnvironmentCheckStatus = "ready" | "warning" | "missing"
export type EnvironmentCheck = {
  readonly id: "java" | "javac" | "python" | "git" | "homebrew" | "codex" | "gradle"
  readonly label: string
  readonly required: boolean
  readonly status: EnvironmentCheckStatus
  readonly version: string | null
  readonly executable: string | null
  readonly detail: string
  readonly installHint: string | null
  readonly installCommand: string | null
}

export type EnvironmentReport = {
  readonly checkedAt: string
  readonly platform: NodeJS.Platform
  readonly workspacePath: string | null
  readonly template: {
    readonly id: "spring-boot-rest"
    readonly version: number
    readonly displayName: string
    readonly requiredJavaMajor: number
    readonly entryFile: string
    readonly guideFile: string
    readonly testCommand: string
  } | null
  readonly ready: boolean
  readonly canInitializeTemplate: boolean
  readonly items: readonly EnvironmentCheck[]
}

type CommandResult = {
  readonly exitCode: number | null
  readonly stdout: string
  readonly stderr: string
}

type CommandRunner = (
  executable: string,
  args: readonly string[],
  timeoutMs: number,
) => Promise<CommandResult>

type EnvironmentServiceOptions = {
  readonly workspaceRoot: () => string | null
  readonly platform?: NodeJS.Platform
  readonly env?: NodeJS.ProcessEnv
  readonly now?: () => Date
  readonly run?: CommandRunner
}

const MAX_OUTPUT_BYTES = 64 * 1024

function boundedAppend(current: string, chunk: Buffer | string): string {
  const next = `${current}${chunk.toString()}`
  return Buffer.byteLength(next, "utf8") <= MAX_OUTPUT_BYTES
    ? next
    : Buffer.from(next, "utf8").subarray(0, MAX_OUTPUT_BYTES).toString("utf8")
}

async function defaultRunner(
  executable: string,
  args: readonly string[],
  timeoutMs: number,
): Promise<CommandResult> {
  return await new Promise((resolve) => {
    let stdout = ""
    let stderr = ""
    let settled = false
    const child = spawn(executable, [...args], {
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    })
    const finish = (exitCode: number | null): void => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({ exitCode, stdout, stderr })
    }
    const timer = setTimeout(() => {
      child.kill("SIGKILL")
      finish(null)
    }, timeoutMs)
    child.stdout.on("data", (chunk: Buffer) => {
      stdout = boundedAppend(stdout, chunk)
    })
    child.stderr.on("data", (chunk: Buffer) => {
      stderr = boundedAppend(stderr, chunk)
    })
    child.once("error", () => finish(null))
    child.once("close", (code) => finish(code))
  })
}

function executableCandidates(
  name: string,
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
): readonly string[] {
  const suffixes = platform === "win32"
    ? (env["PATHEXT"] ?? ".EXE;.CMD;.BAT").split(";")
    : [""]
  const pathEntries = (env["PATH"] ?? "").split(delimiter).filter(Boolean)
  const common = platform === "darwin"
    ? ["/opt/homebrew/bin", "/usr/local/bin", "/usr/bin", "/bin"]
    : platform === "win32"
      ? []
      : ["/usr/local/bin", "/usr/bin", "/bin", "/snap/bin"]
  const directories = [...new Set([...pathEntries, ...common])]
  return directories.flatMap((directory) =>
    suffixes.map((suffix) => join(directory, `${name}${suffix.toLowerCase()}`)),
  )
}

async function findExecutable(
  name: string,
  platform: NodeJS.Platform,
  env: NodeJS.ProcessEnv,
): Promise<string | null> {
  for (const candidate of executableCandidates(name, platform, env)) {
    try {
      await access(candidate, platform === "win32" ? constants.F_OK : constants.X_OK)
      return candidate
    } catch {
      // Try the next PATH candidate.
    }
  }
  return null
}

function firstVersionLine(output: string): string | null {
  const line = output
    .split(/\r?\n/u)
    .map((value) => value.trim())
    .find(Boolean)
  return line ?? null
}

function javaMajor(output: string): number | null {
  const quoted = output.match(/version\s+"(?<version>[0-9]+)(?:\.[^"]*)?"/u)?.groups?.["version"]
  const plain = output.match(/(?:javac|openjdk)\s+(?<version>[0-9]+)(?:\.[^\s]*)?/u)?.groups?.["version"]
  const candidate = quoted ?? plain
  if (candidate === undefined) return null
  const parsed = Number.parseInt(candidate, 10)
  return Number.isSafeInteger(parsed) ? parsed : null
}

async function commandCheck(options: {
  readonly id: EnvironmentCheck["id"]
  readonly label: string
  readonly required: boolean
  readonly executableName: string
  readonly args: readonly string[]
  readonly platform: NodeJS.Platform
  readonly env: NodeJS.ProcessEnv
  readonly run: CommandRunner
  readonly ready?: (output: string) => boolean
  readonly missingDetail: string
  readonly installHint: string
  readonly installCommand: string | null
}): Promise<EnvironmentCheck> {
  const executable = await findExecutable(
    options.executableName,
    options.platform,
    options.env,
  )
  if (executable === null) {
    return {
      id: options.id,
      label: options.label,
      required: options.required,
      status: "missing",
      version: null,
      executable: null,
      detail: options.missingDetail,
      installHint: options.installHint,
      installCommand: options.installCommand,
    }
  }
  const result = await options.run(executable, options.args, 5_000)
  const output = `${result.stdout}\n${result.stderr}`.trim()
  const version = firstVersionLine(output)
  const accepted = result.exitCode === 0 && (options.ready?.(output) ?? true)
  return {
    id: options.id,
    label: options.label,
    required: options.required,
    status: accepted ? "ready" : "warning",
    version,
    executable,
    detail: accepted
      ? `${options.label} 실행 파일을 확인했습니다.`
      : `${options.label}가 설치되어 있지만 요구 버전 또는 실행 상태를 확인해야 합니다.`,
    installHint: accepted ? null : options.installHint,
    installCommand: accepted ? null : options.installCommand,
  }
}

function macCommand(command: string, platform: NodeJS.Platform): string | null {
  return platform === "darwin" ? command : null
}

export class EnvironmentService {
  private readonly platform: NodeJS.Platform
  private readonly env: NodeJS.ProcessEnv
  private readonly now: () => Date
  private readonly run: CommandRunner

  constructor(private readonly options: EnvironmentServiceOptions) {
    this.platform = options.platform ?? process.platform
    this.env = options.env ?? process.env
    this.now = options.now ?? (() => new Date())
    this.run = options.run ?? defaultRunner
  }

  async inspect(): Promise<IpcResult<EnvironmentReport>> {
    const root = this.options.workspaceRoot()
    const javaInstall = this.platform === "darwin"
      ? "Homebrew가 있다면 brew install --cask temurin@21을 검토하세요."
      : "Adoptium Temurin 또는 다른 Java 21 JDK를 설치하고 JAVA_HOME을 설정하세요."
    const javaCommand = macCommand("brew install --cask temurin@21", this.platform)
    const pythonCommand = macCommand("brew install python", this.platform)

    const [java, javac, python, git, homebrew, codex] = await Promise.all([
      commandCheck({
        id: "java",
        label: "Java Runtime",
        required: true,
        executableName: "java",
        args: ["-version"],
        platform: this.platform,
        env: this.env,
        run: this.run,
        ready: (output) => (javaMajor(output) ?? 0) >= 21,
        missingDetail: "Java Runtime을 찾지 못했습니다.",
        installHint: javaInstall,
        installCommand: javaCommand,
      }),
      commandCheck({
        id: "javac",
        label: "Java Compiler",
        required: true,
        executableName: "javac",
        args: ["-version"],
        platform: this.platform,
        env: this.env,
        run: this.run,
        ready: (output) => (javaMajor(output) ?? 0) >= 21,
        missingDetail: "javac를 찾지 못했습니다. JRE가 아닌 JDK 21이 필요합니다.",
        installHint: javaInstall,
        installCommand: javaCommand,
      }),
      commandCheck({
        id: "python",
        label: "Python 3",
        required: false,
        executableName: "python3",
        args: ["--version"],
        platform: this.platform,
        env: this.env,
        run: this.run,
        missingDetail: "Python 3를 찾지 못했습니다. Gradle 압축 해제의 보조 수단으로 사용할 수 있습니다.",
        installHint: "Python 공식 설치 프로그램 또는 시스템 패키지 관리자를 사용하세요.",
        installCommand: pythonCommand,
      }),
      commandCheck({
        id: "git",
        label: "Git",
        required: false,
        executableName: "git",
        args: ["--version"],
        platform: this.platform,
        env: this.env,
        run: this.run,
        missingDetail: "Git을 찾지 못했습니다.",
        installHint: "Git 공식 설치 프로그램 또는 시스템 패키지 관리자를 사용하세요.",
        installCommand: macCommand("brew install git", this.platform),
      }),
      commandCheck({
        id: "homebrew",
        label: "Homebrew",
        required: false,
        executableName: "brew",
        args: ["--version"],
        platform: this.platform,
        env: this.env,
        run: this.run,
        missingDetail: this.platform === "darwin"
          ? "Homebrew를 찾지 못했습니다. 필수는 아니며 설치 명령은 사용자가 공식 안내에서 직접 확인해야 합니다."
          : "Homebrew 검사는 macOS에서만 의미가 있습니다.",
        installHint: "Homebrew 공식 설치 안내를 확인하세요.",
        installCommand: null,
      }),
      commandCheck({
        id: "codex",
        label: "Codex CLI",
        required: false,
        executableName: "codex",
        args: ["--version"],
        platform: this.platform,
        env: this.env,
        run: this.run,
        missingDetail: "Codex CLI를 찾지 못했습니다. Codex Provider를 사용하지 않으면 필요하지 않습니다.",
        installHint: "OpenAI의 Codex CLI 공식 설치 안내를 사용하세요.",
        installCommand: null,
      }),
    ])

    let marker = null
    let gradle: EnvironmentCheck
    let canInitializeTemplate = false
    if (root === null) {
      gradle = {
        id: "gradle",
        label: "Gradle 실행 환경",
        required: true,
        status: "missing",
        version: null,
        executable: null,
        detail: "먼저 실습 폴더를 선택하세요.",
        installHint: "빈 폴더를 선택한 뒤 Spring Boot 실습 환경을 만드세요.",
        installCommand: null,
      }
    } else {
      marker = await readWorkspaceTemplateMarker(root)
      let rootEntries: readonly string[] = []
      try {
        const { readdir } = await import("node:fs/promises")
        rootEntries = (await readdir(root)).filter((name) => name !== ".DS_Store")
      } catch {
        rootEntries = []
      }
      canInitializeTemplate = marker === null && rootEntries.length === 0
      const wrapper = join(root, this.platform === "win32" ? "gradlew.bat" : "gradlew")
      let wrapperReady = false
      try {
        const info = await stat(wrapper)
        await access(wrapper, this.platform === "win32" ? constants.F_OK : constants.X_OK)
        wrapperReady = info.isFile()
      } catch {
        wrapperReady = false
      }
      const accepted = marker?.id === "spring-boot-rest" && wrapperReady
      gradle = {
        id: "gradle",
        label: "Gradle 실습 프로젝트",
        required: true,
        status: accepted ? "ready" : "missing",
        version: marker === null ? null : `template-${marker.version}`,
        executable: wrapperReady ? wrapper : null,
        detail: accepted
          ? "Study Builder Spring Boot 템플릿과 Gradle 실행 파일을 확인했습니다."
          : canInitializeTemplate
            ? "빈 폴더입니다. Spring Boot 실습 템플릿을 만들 수 있습니다."
            : "Study Builder 템플릿이 아니거나 Gradle 실행 파일이 없습니다.",
        installHint: accepted ? null : "빈 Workspace에 Study Builder 템플릿을 생성하세요.",
        installCommand: null,
      }
    }

    const items = [java, javac, gradle, python, git, homebrew, codex]
    return {
      ok: true,
      value: {
        checkedAt: this.now().toISOString(),
        platform: this.platform,
        workspacePath: root,
        template: marker,
        ready: items.filter((item) => item.required).every((item) => item.status === "ready"),
        canInitializeTemplate,
        items,
      },
    }
  }
}
