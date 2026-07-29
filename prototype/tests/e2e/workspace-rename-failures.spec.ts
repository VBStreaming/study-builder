import { once } from "node:events"
import { mkdir, readFile, stat, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { _electron as electron, expect, test } from "@playwright/test"
import type { ElectronApplication, Page, TestInfo } from "@playwright/test"

const projectRoot = fileURLToPath(new URL("../..", import.meta.url))
const mainPath = join(projectRoot, "dist/electron/main.mjs")
const evidenceRoot = join(projectRoot, ".omo/evidence/task-9")
const originalFile = "export const original = true\n"

type FailureScenario = {
  readonly title: string
  readonly seam:
    | "file-copy"
    | "file-recheck"
    | "file-unlink"
    | "directory-copy"
    | "directory-source-recheck"
    | "destination-manifest"
  readonly source: string
  readonly destination: string
  readonly code: "IO_ERROR" | "CONFLICT"
  readonly message: string
  readonly destinationExists: boolean
  readonly destinationContent?: string
}

const failureScenarios: readonly FailureScenario[] = [
  {
    title: "file copy",
    seam: "file-copy",
    source: "file.ts",
    destination: "file-copy.ts",
    code: "IO_ERROR",
    message: "파일 작업에 실패했습니다.",
    destinationExists: false,
  },
  {
    title: "file revision recheck",
    seam: "file-recheck",
    source: "file.ts",
    destination: "file-recheck.ts",
    code: "CONFLICT",
    message: "다른 변경과 충돌했습니다.",
    destinationExists: true,
    destinationContent: originalFile,
  },
  {
    title: "file unlink",
    seam: "file-unlink",
    source: "file.ts",
    destination: "file-unlink.ts",
    code: "IO_ERROR",
    message: "파일 작업에 실패했습니다.",
    destinationExists: true,
    destinationContent: originalFile,
  },
  {
    title: "directory copy",
    seam: "directory-copy",
    source: "folder",
    destination: "folder-copy",
    code: "IO_ERROR",
    message: "파일 작업에 실패했습니다.",
    destinationExists: false,
  },
  {
    title: "directory source revision recheck",
    seam: "directory-source-recheck",
    source: "folder",
    destination: "folder-recheck",
    code: "CONFLICT",
    message: "다른 변경과 충돌했습니다.",
    destinationExists: true,
    destinationContent: originalFile,
  },
  {
    title: "directory destination manifest verification",
    seam: "destination-manifest",
    source: "folder",
    destination: "folder-manifest",
    code: "CONFLICT",
    message: "다른 변경과 충돌했습니다.",
    destinationExists: true,
    destinationContent: "tampered destination\n",
  },
]

async function launchFailure(
  testInfo: TestInfo,
  seam: FailureScenario["seam"] | "directory-trash",
) {
  const workspace = testInfo.outputPath("workspace")
  const outside = testInfo.outputPath("outside")
  const trash = testInfo.outputPath("Trash")
  await mkdir(join(workspace, "folder"), { recursive: true })
  await mkdir(join(workspace, "ux-folder"), { recursive: true })
  await mkdir(outside, { recursive: true })
  await mkdir(trash, { recursive: true })
  await writeFile(join(workspace, "file.ts"), originalFile)
  await writeFile(join(workspace, "folder", "main.ts"), originalFile)
  await writeFile(join(workspace, "ux-folder", "main.ts"), originalFile)
  await writeFile(join(outside, "sentinel.txt"), "outside unchanged\n")
  const app = await electron.launch({
    args: [mainPath, `--user-data-dir=${testInfo.outputPath("user-data")}`],
    cwd: projectRoot,
    env: {
      ...process.env,
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_WORKSPACE: workspace,
      STUDY_BUILDER_TEST_TRASH_DIR: trash,
      STUDY_BUILDER_TEST_RENAME_FAILURE: seam,
    },
  })
  const page = await app.firstWindow()
  await page.getByRole("button", { name: "학습 모드 열기" }).click()
  await page.getByRole("button", { name: "작업공간 폴더 선택" }).click()
  await expect(page.getByLabel("프로젝트 파일 트리")).toBeVisible()
  return { app, page, workspace, outside }
}

async function invokeRename(
  page: Page,
  source: string,
  destination: string,
) {
  return page.evaluate(async ({ sourcePath, destinationPath }) => {
    const api = window.studyBuilder
    if (api === undefined) throw new Error("Study Builder bridge unavailable")
    const tree = await api.workspace.tree({ relativePath: "", maxDepth: 20 })
    if (!tree.ok) return tree
    const entry = tree.value.find((candidate) =>
      candidate.relativePath === sourcePath)
    if (entry === undefined) throw new Error("Rename source unavailable")
    return api.workspace.rename({
      fromRelativePath: sourcePath,
      toRelativePath: destinationPath,
      expectedRevision: entry.revision,
    })
  }, { sourcePath: source, destinationPath: destination })
}

async function pathExists(target: string): Promise<boolean> {
  try {
    await stat(target)
    return true
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return false
    }
    throw error
  }
}

async function closeGracefully(app: ElectronApplication) {
  const child = app.process()
  const waitForExit = async (timeoutMs: number) => {
    if (child.exitCode !== null || child.signalCode !== null) return true
    return Promise.race([
      once(child, "exit").then(() => true),
      new Promise<false>((resolve) =>
        setTimeout(() => resolve(false), timeoutMs)),
    ])
  }
  await app.evaluate(({ app: electronApp }) => {
    setImmediate(() => electronApp.quit())
  }).catch(() => undefined)
  const graceful = await waitForExit(2_000)
  let fallbackUsed = false
  if (!graceful) {
    fallbackUsed = true
    child.kill("SIGTERM")
    if (!(await waitForExit(1_000))) child.kill("SIGKILL")
  }
  expect(graceful).toBe(true)
  expect(fallbackUsed).toBe(false)
  expect(child.exitCode !== null || child.signalCode !== null).toBe(true)
}

for (const scenario of failureScenarios) {
  test(`preserves data through injected ${scenario.title} failure`, async ({}, testInfo) => {
    // Given: a real Electron Workspace with one explicit Main-only rename failure seam.
    const { app, page, workspace, outside } = await launchFailure(
      testInfo,
      scenario.seam,
    )
    try {
      // When: Renderer invokes the public rename contract through preload and Main.
      const result = await invokeRename(
        page,
        scenario.source,
        scenario.destination,
      )

      // Then: the normalized failure preserves source, partial-copy policy, and outside bytes.
      expect(result).toEqual({
        ok: false,
        error: {
          code: scenario.code,
          message: scenario.message,
          retryable: true,
        },
      })
      expect(await pathExists(join(workspace, scenario.source))).toBe(true)
      expect(await pathExists(join(workspace, scenario.destination)))
        .toBe(scenario.destinationExists)
      expect(await readFile(join(outside, "sentinel.txt"), "utf8"))
        .toBe("outside unchanged\n")
      if (scenario.destinationContent !== undefined) {
        const destinationFile = scenario.source === "file.ts"
          ? join(workspace, scenario.destination)
          : join(workspace, scenario.destination, "main.ts")
        expect(await readFile(destinationFile, "utf8"))
          .toBe(scenario.destinationContent)
      }
      if (scenario.seam === "file-recheck") {
        expect(await readFile(join(workspace, "file.ts"), "utf8"))
          .toBe("changed during rename\n")
      }
      if (scenario.seam === "directory-source-recheck") {
        expect(await readFile(join(workspace, "folder", "late.ts"), "utf8"))
          .toBe("late source mutation\n")
      }
    } finally {
      await closeGracefully(app)
    }
  })
}

test("keeps both directories and uses local paths after injected directory Trash failure", async ({}, testInfo) => {
  // Given: a real Electron Workspace whose directory source retirement fails in Main.
  const { app, page, workspace, outside } = await launchFailure(
    testInfo,
    "directory-trash",
  )
  try {
    // When: one raw IPC rename and one UI rename reach the failing Trash seam.
    const result = await invokeRename(page, "folder", "folder-trash-copy")
    expect(result).toEqual({
      ok: false,
      error: {
        code: "IO_ERROR",
        message: "The folder was copied, but the original could not be moved to Trash. Both folders remain; review them before continuing.",
        retryable: false,
      },
    })
    const tree = page.getByLabel("프로젝트 파일 트리")
    await expect(tree.getByRole("button", { name: "ux-folder" })).toBeVisible()
    await tree.getByRole("button", { name: "ux-folder" }).click()
    await page.getByRole("button", { name: "이름 변경" }).click()
    await page.getByLabel("상대 경로").fill("ux-folder-copy")
    await page.getByRole("dialog").getByRole("button", {
      name: "이름 변경",
      exact: true,
    }).click()

    // Then: Main leaks no path, while Renderer names only its validated pending paths.
    await expect(page.getByRole("alert").filter({
      hasText: "ux-folder와 ux-folder-copy가 모두 남아 있습니다.",
    })).toBeVisible()
    expect(await pathExists(join(workspace, "folder"))).toBe(true)
    expect(await pathExists(join(workspace, "folder-trash-copy"))).toBe(true)
    expect(await pathExists(join(workspace, "ux-folder"))).toBe(true)
    expect(await pathExists(join(workspace, "ux-folder-copy"))).toBe(true)
    expect(await readFile(join(outside, "sentinel.txt"), "utf8"))
      .toBe("outside unchanged\n")
    await page.screenshot({
      path: join(evidenceRoot, "task-9-electron-rename-failures.png"),
    })
  } finally {
    await closeGracefully(app)
  }
})
