import { execFile } from "node:child_process"
import { once } from "node:events"
import { chmod, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { _electron as electron, expect, test } from "@playwright/test"
import type { ElectronApplication, Page } from "@playwright/test"
import type {} from "../../src/electron-api.d.ts"
import { startFakeProvider } from "./assistant-fixture"
import { markPracticeWorkspace } from "./helpers/practice-template"

const execFileAsync = promisify(execFile)
const projectRoot = resolve(fileURLToPath(new URL("../..", import.meta.url)))
const releaseRoot = join(projectRoot, "release")
const productName = "Study Builder"
const proposal =
  '패키지 Smoke Test 수정안입니다.<study-builder-proposal>{"relativePath":"PostController.java","baseRevision":0,"replacement":"@PostMapping(\\"/posts\\")\\n"}</study-builder-proposal>'

async function walkApplications(root: string, depth = 0): Promise<string[]> {
  if (depth > 7) return []
  let entries
  try {
    entries = await readdir(root, { withFileTypes: true })
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return []
    throw error
  }
  const applications: string[] = []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const path = join(root, entry.name)
    if (entry.name === `${productName}.app`) applications.push(path)
    else applications.push(...await walkApplications(path, depth + 1))
  }
  return applications
}

async function packagedExecutable(): Promise<string> {
  const override = process.env["STUDY_BUILDER_PACKAGED_APP"]
  const applications = override === undefined
    ? await walkApplications(releaseRoot)
    : [resolve(override)]
  const candidates = await Promise.all(applications.map(async (path) => ({
    path,
    modifiedAt: (await stat(path)).mtimeMs,
  })))
  candidates.sort((left, right) => right.modifiedAt - left.modifiedAt)
  const application = candidates[0]?.path
  if (application === undefined) {
    throw new Error("No Study Builder.app found under release/. Run npm run package:dir first.")
  }
  return join(application, "Contents", "MacOS", productName)
}

function cleanEnvironment(overrides: Record<string, string>): Record<string, string> {
  const environment: Record<string, string> = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (value !== undefined) environment[key] = value
  }
  delete environment["ELECTRON_RUN_AS_NODE"]
  delete environment["ELECTRON_RENDERER_URL"]
  for (const key of [
    "ANTHROPIC_API_KEY",
    "AZURE_OPENAI_API_KEY",
    "GOOGLE_API_KEY",
    "OPENAI_API_KEY",
  ]) delete environment[key]
  return { ...environment, ...overrides }
}

async function prepareWorkspace(workspace: string): Promise<void> {
  await mkdir(workspace, { recursive: true })
  await writeFile(join(workspace, "PostController.java"), '@PostMapping("/post")\n')
  await writeFile(join(workspace, "gradlew"), [
    "#!/bin/sh",
    "if grep -q '\"/posts\"' PostController.java; then",
    "  printf 'PostControllerTest passed\\n'",
    "  exit 0",
    "fi",
    "printf 'Expected status: 201\\nActual status: 404\\nPOST /posts\\nPostControllerTest FAILED\\n'",
    "exit 1",
    "",
  ].join("\n"))
  await chmod(join(workspace, "gradlew"), 0o755)
  await markPracticeWorkspace(workspace)
}

async function descendants(rootPid: number): Promise<number[]> {
  const { stdout } = await execFileAsync("ps", ["-Ao", "pid=,ppid="])
  const children = new Map<number, number[]>()
  for (const line of stdout.split("\n")) {
    const [pidText, parentText] = line.trim().split(/\s+/u)
    const pid = Number.parseInt(pidText ?? "", 10)
    const parent = Number.parseInt(parentText ?? "", 10)
    if (!Number.isSafeInteger(pid) || !Number.isSafeInteger(parent)) continue
    const values = children.get(parent) ?? []
    values.push(pid)
    children.set(parent, values)
  }
  const found: number[] = []
  const pending = [...(children.get(rootPid) ?? [])]
  while (pending.length > 0) {
    const pid = pending.shift()
    if (pid === undefined) break
    found.push(pid)
    pending.push(...(children.get(pid) ?? []))
  }
  return found
}

function alive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return !(error instanceof Error && "code" in error && error.code === "ESRCH")
  }
}

async function closePackaged(app: ElectronApplication): Promise<readonly number[]> {
  const child = app.process()
  const processIds = child.pid === undefined ? [] : await descendants(child.pid)
  await app.evaluate(({ app: electronApp }) => {
    setImmediate(() => electronApp.quit())
  }).catch(() => app.close())
  if (child.exitCode === null && child.signalCode === null) {
    await Promise.race([
      once(child, "exit"),
      new Promise((resolve) => setTimeout(resolve, 10_000)),
    ])
  }
  if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL")
  const deadline = Date.now() + 5_000
  let leaked = processIds.filter(alive)
  while (leaked.length > 0 && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 50))
    leaked = leaked.filter(alive)
  }
  return leaked
}

async function launchPackaged(
  executablePath: string,
  userData: string,
  workspace: string,
  trash: string,
): Promise<{ readonly app: ElectronApplication; readonly page: Page }> {
  const app = await electron.launch({
    executablePath,
    args: [`--user-data-dir=${userData}`],
    env: cleanEnvironment({
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_WORKSPACE: workspace,
      STUDY_BUILDER_TEST_TRASH_DIR: trash,
    }),
  })
  return { app, page: await app.firstWindow() }
}

async function configureProvider(page: Page, baseUrl: string): Promise<void> {
  await page.getByRole("button", { name: "AI 제공자 설정" }).click()
  await page.getByLabel("제공자 이름").fill("Packaged smoke fixture")
  await page.getByLabel("유형").selectOption("openai-compatible")
  await page.getByLabel("Base URL").fill(baseUrl)
  await page.getByLabel("모델").fill("fixture-model")
  await page.getByLabel("API 키").fill("packaged-smoke-key")
  await page.getByRole("button", { name: "추가", exact: true }).last().click()
  await page.getByRole("button", { name: "제공자 설정 닫기" }).click()
}

if (process.platform !== "darwin") {
  test("@packaged requires the certified macOS packaging host", () => {
    throw new Error("Packaged Electron smoke is intentionally macOS-only")
  })
} else {
  test("@packaged launches the unsigned package and completes the desktop smoke", async () => {
    test.setTimeout(120_000)
    const executablePath = await packagedExecutable()
    const root = await mkdtemp(join(tmpdir(), "study-builder-packaged-"))
    const userData = join(root, "user-data")
    const workspace = join(root, "workspace")
    const trash = join(root, "trash")
    await Promise.all([
      mkdir(userData, { recursive: true }),
      mkdir(trash, { recursive: true }),
      prepareWorkspace(workspace),
    ])
    const fake = await startFakeProvider(proposal)
    let first: ElectronApplication | undefined
    let second: ElectronApplication | undefined
    try {
      const launched = await launchPackaged(executablePath, userData, workspace, trash)
      first = launched.app
      const { page } = launched
      await expect(page.getByRole("heading", { name: "오늘 이어서 배울까요?" })).toBeVisible()
      await page.getByRole("button", { name: "학습 모드 열기" }).click()
      await page.getByRole("button", { name: "작업공간 폴더 선택" }).click()
      await expect(page.getByTestId("practice-screen")).toHaveAttribute(
        "data-environment-state",
        "ready",
      )
      await page
        .getByRole("tree", { name: "프로젝트 파일 트리" })
        .getByRole("button", { name: "PostController.java", exact: true })
        .click()
      await expect(page.locator(".code-editor .monaco-editor")).toBeVisible()
      await configureProvider(page, fake.baseUrl)

      await page.getByRole("button", { name: "테스트 실행" }).last().click()
      await page.getByRole("button", { name: "실행", exact: true }).click()
      await expect(page.getByText("테스트 결과 · 실패")).toBeVisible()
      await page.getByRole("button", { name: "AI와 원인 찾기" }).click()
      await page.getByRole("button", { name: /이 문맥으로 질문하기/u }).click()
      await page.getByRole("button", { name: /수정안 검토/u }).click()
      await page.getByRole("button", { name: "적용", exact: true }).click()
      await page.getByRole("button", { name: "저장", exact: true }).click()
      await expect.poll(() => readFile(join(workspace, "PostController.java"), "utf8"))
        .toContain('/posts')

      await page.getByRole("button", { name: "테스트 다시 실행" }).click()
      await page.getByRole("button", { name: "실행", exact: true }).click()
      await expect(page.getByText("테스트 결과 · 통과")).toBeVisible()
      await page.getByRole("button", { name: /노트로 저장/ }).click()
      await page.getByRole("button", { name: "위키에 적용" }).click()
      await expect(page.getByText("실습에서 확인한 내용")).toBeVisible()

      await expect.poll(
        () => page.evaluate(async () => {
          const api = window.studyBuilder
          if (api === undefined) throw new Error("Packaged preload bridge unavailable")
          const current = await api.appState.get()
          if (!current.ok) return current
          return api.appState.update({
            expectedRevision: current.value.revision,
            patch: { step: 4 },
          })
        }),
        { timeout: 5_000 },
      ).toMatchObject({
        ok: true,
        value: {
          state: { step: 4 },
        },
      })
      expect(await closePackaged(first)).toEqual([])
      first = undefined

      const relaunched = await launchPackaged(executablePath, userData, workspace, trash)
      second = relaunched.app
      await expect(relaunched.page.getByText("실습에서 확인한 내용")).toBeVisible()
      const restored = await relaunched.page.evaluate(async () => {
        const state = await window.studyBuilder?.appState.get()
        const providers = await window.studyBuilder?.provider.list()
        return {
          step: state?.ok ? state.value.state["step"] : null,
          provider: providers?.ok
            ? providers.value.find((entry) => entry.isDefault)
            : null,
        }
      })
      expect(restored).toMatchObject({
        step: 4,
        provider: {
          name: "Packaged smoke fixture",
          model: "fixture-model",
          hasKey: true,
          isDefault: true,
        },
      })
      expect(await closePackaged(second)).toEqual([])
      second = undefined
    } finally {
      if (first !== undefined) await closePackaged(first)
      if (second !== undefined) await closePackaged(second)
      await fake.close()
      await rm(root, { recursive: true, force: true })
    }
  })
}
