import { once } from "node:events"
import { mkdir, readFile, stat, symlink, unlink, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { _electron as electron, expect, test } from "@playwright/test"
import type { Page, TestInfo } from "@playwright/test"

const projectRoot = fileURLToPath(new URL("../..", import.meta.url))
const mainPath = join(projectRoot, "dist/electron/main.mjs")
const evidenceRoot = join(projectRoot, ".omo/evidence/task-9")

async function launchWorkspace(testInfo: TestInfo) {
  const workspace = testInfo.outputPath("workspace")
  const trash = testInfo.outputPath("Trash")
  await mkdir(join(workspace, "src"), { recursive: true })
  await mkdir(trash, { recursive: true })
  await writeFile(
    join(workspace, "src", "main.ts"),
    "export const initial = true\n",
  )
  const app = await electron.launch({
    args: [mainPath, `--user-data-dir=${testInfo.outputPath("user-data")}`],
    cwd: projectRoot,
    env: {
      ...process.env,
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_WORKSPACE: workspace,
      STUDY_BUILDER_TEST_TRASH_DIR: trash,
    },
  })
  const page = await app.firstWindow()
  await page.getByRole("button", { name: "학습 모드 열기" }).click()
  await expect(page.getByTestId("practice-screen")).toBeVisible()
  await page.getByRole("button", { name: "작업공간 폴더 선택" }).click()
  await expect(
    page.getByRole("tree", { name: "프로젝트 파일 트리" })
      .getByRole("button", { name: "main.ts", exact: true }),
  ).toBeVisible()
  return { app, page, workspace, trash }
}

async function replaceEditorText(page: Page, text: string) {
  const editor = page.locator(".monaco-editor")
  await expect(editor).toBeVisible()
  const textbox = page.getByRole("textbox", { name: /코드 편집기$/u })
  await textbox.focus()
  await textbox.press("Meta+A")
  await page.keyboard.insertText(text)
  await expect(page.getByRole("button", { name: "저장", exact: true })).toBeEnabled()
}

async function closeWorkspaceApp(
  app: Awaited<ReturnType<typeof electron.launch>>,
) {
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
  if (!graceful) {
    child.kill("SIGTERM")
    if (!(await waitForExit(1_000))) child.kill("SIGKILL")
  }
  expect(graceful).toBe(true)
  expect(child.exitCode !== null || child.signalCode !== null).toBe(true)
}

test("creates renames edits saves and moves entries to OS trash", async ({}, testInfo) => {
  // Given: a real Electron window with a picker-derived temporary workspace and injected OS Trash.
  const { app, page, workspace, trash } = await launchWorkspace(testInfo)
  try {
    const practice = page.getByTestId("practice-screen")
    const fileSearch = practice.getByLabel("프로젝트 파일 검색")
    await page.keyboard.press("Meta+k")
    await expect(fileSearch).toBeFocused()
    await fileSearch.fill("main.ts")
    await expect(page.getByRole("tree", { name: "프로젝트 파일 트리" }).getByRole("button", {
      name: "main.ts",
      exact: true,
    })).toBeVisible()
    await fileSearch.fill("missing-file")
    await expect(page.getByText("일치하는 파일이 없습니다.")).toBeVisible()
    await fileSearch.fill("")

    // When: the user creates and saves a file, creates and renames a folder, then confirms trash.
    const tree = page.getByRole("tree", { name: "프로젝트 파일 트리" })
    await tree.getByRole("button", { name: "src", exact: true }).click()
    await page.getByRole("button", { name: "새 파일", exact: true }).click()
    await page.getByLabel("항목 이름").fill("NewFile.ts")
    await page.getByLabel("항목 이름").press("Enter")
    await expect(tree.getByRole("button", { name: "NewFile.ts", exact: true })).toBeVisible()
    await expect.poll(() => readFile(join(workspace, "src", "NewFile.ts"), "utf8")).toBe("")
    await replaceEditorText(page, "export const changed = true\n")
    await page.getByRole("button", { name: "저장", exact: true }).click()
    await expect(page.getByRole("status").filter({ hasText: "파일을 저장했습니다." })).toBeVisible()
    await expect.poll(() => readFile(join(workspace, "src", "NewFile.ts"), "utf8"))
      .toBe("export const changed = true\n")

    await page.getByRole("button", { name: "새 폴더", exact: true }).click()
    await page.getByLabel("항목 이름").fill("notes")
    await page.getByLabel("항목 이름").press("Enter")
    await tree.getByRole("button", { name: "notes", exact: true }).click()
    await page.getByRole("button", { name: "notes 이름 변경", exact: true }).click()
    await page.getByLabel("새 이름").fill("notes-renamed")
    await page.getByLabel("새 이름").press("Enter")
    await expect(tree.getByRole("button", { name: "notes-renamed", exact: true })).toBeVisible()
    expect((await stat(join(trash, "notes"))).isDirectory()).toBe(true)

    await tree.getByRole("button", { name: "NewFile.ts", exact: true }).click()
    await page.getByRole("button", { name: "NewFile.ts 이름 변경", exact: true }).click()
    await page.getByLabel("새 이름").fill("Renamed.ts")
    await page.getByLabel("새 이름").press("Enter")
    await page.getByRole("button", { name: "Renamed.ts 휴지통으로 이동", exact: true }).click()
    await page.getByRole("button", { name: "취소" }).click()
    expect(await readFile(join(workspace, "src", "Renamed.ts"), "utf8")).toContain("changed")
    await page.getByRole("button", { name: "Renamed.ts 휴지통으로 이동", exact: true }).click()
    await page.getByRole("dialog").getByRole("button", { name: "휴지통으로 이동", exact: true }).click()

    // Then: no permanent delete occurs and the responsive file tree remains visible at 1024px.
    await expect(tree.getByRole("button", { name: "Renamed.ts", exact: true })).toHaveCount(0)
    expect(await readFile(join(trash, "Renamed.ts"), "utf8")).toContain("changed")
    await page.setViewportSize({ width: 1024, height: 768 })
    const width = await page.locator(".project-file-tree").evaluate(
      (element) => element.getBoundingClientRect().width,
    )
    expect(width).toBeGreaterThanOrEqual(168)
    await page.screenshot({ path: join(evidenceRoot, "task-9-workspace-file-management.png") })
  } finally {
    await closeWorkspaceApp(app)
  }
})

test("rejects overwrite escape and renderer-dirty operations while detecting external changes", async ({}, testInfo) => {
  // Given: a real selected file with a clean authoritative revision.
  const { app, page, workspace } = await launchWorkspace(testInfo)
  try {
    const tree = page.getByRole("tree", { name: "프로젝트 파일 트리" })
    await tree.getByRole("button", { name: "main.ts", exact: true }).click()

    // When: invalid main requests, an overwrite rename, and a dirty external change are attempted.
    const boundary = await page.evaluate(async () => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge unavailable")
      const loaded = await api.file.read({ relativePath: "src/main.ts" })
      const revision = loaded.ok ? loaded.value.revision : 0
      return {
        traversal: await api.file.read({ relativePath: "../secret" }),
        unconfirmed: await Reflect.apply(api.file.write, api.file, [{
          relativePath: "src/main.ts",
          content: "blocked",
          expectedRevision: revision,
          confirmed: false,
        }]),
        oversized: await api.file.write({
          relativePath: "src/main.ts",
          content: "x".repeat(2 * 1_024 * 1_024 + 1),
          expectedRevision: revision,
          confirmed: true,
        }),
        overwrite: await api.workspace.rename({
          fromRelativePath: "src/main.ts",
          toRelativePath: "src/main.ts",
          expectedRevision: revision,
        }),
      }
    })
    expect(boundary.traversal).toMatchObject({ ok: false, error: { code: "PERMISSION_DENIED" } })
    expect(boundary.unconfirmed).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } })
    expect(boundary.oversized).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } })
    expect(boundary.overwrite).toMatchObject({ ok: false, error: { code: "CONFLICT" } })

    await page.evaluate(() => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge unavailable")
      const state = globalThis as typeof globalThis & {
        workspaceEventPaths?: string[]
        stopWorkspaceEventCapture?: () => void
      }
      state.workspaceEventPaths = []
      state.stopWorkspaceEventCapture = api.workspace.onDidChange((event) => {
        state.workspaceEventPaths?.push(
          ...event.changes.map((change) => change.relativePath),
        )
      })
    })
    const outside = testInfo.outputPath("outside")
    await mkdir(outside)
    await writeFile(join(outside, "secret.txt"), "outside")
    await symlink(outside, join(workspace, "link"))
    await writeFile(join(outside, "secret.txt"), "outside changed")
    await writeFile(join(workspace, "invalid.txt"), Buffer.from([0xFF, 0xFE, 0xFD]))
    await mkdir(join(workspace, "unsafe"))
    await writeFile(join(workspace, "unsafe", ".env"), "TOKEN=private")
    await writeFile(join(workspace, "removed.ts"), "remove me")
    await expect(tree.getByRole("button", { name: "removed.ts", exact: true })).toBeVisible()
    await unlink(join(workspace, "removed.ts"))
    await expect(tree.getByRole("button", { name: "removed.ts", exact: true })).toHaveCount(0)
    await expect(tree.getByRole("button", { name: "unsafe", exact: true })).toBeVisible()
    const adversarial = await page.evaluate(async () => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge unavailable")
      return {
        symlinkRead: await api.file.read({ relativePath: "link/secret.txt" }),
        malformedUtf8: await api.file.read({ relativePath: "invalid.txt" }),
      }
    })
    expect(adversarial.symlinkRead).toMatchObject({
      ok: false,
      error: { code: "PERMISSION_DENIED" },
    })
    expect(adversarial.malformedUtf8).toMatchObject({
      ok: false,
      error: { code: "PERMISSION_DENIED" },
    })
    await tree.getByRole("button", { name: "unsafe", exact: true }).click()
    await page.getByRole("button", { name: "unsafe 이름 변경", exact: true }).click()
    await page.getByLabel("새 이름").fill("unsafe-copy")
    await page.getByLabel("새 이름").press("Enter")
    await expect(page.getByRole("alert").filter({ hasText: "허용되지 않은 작업" })).toBeVisible()
    await page.screenshot({
      path: join(evidenceRoot, "task-9-workspace-adversarial-error.png"),
    })
    await page.getByRole("button", { name: "취소" }).click()
    await expect(stat(join(workspace, "unsafe-copy")))
      .rejects.toMatchObject({ code: "ENOENT" })
    const symlinkEvents = await page.evaluate(() => {
      const state = globalThis as typeof globalThis & {
        workspaceEventPaths?: string[]
      }
      return state.workspaceEventPaths ?? []
    })
    expect(symlinkEvents.some((relativePath) =>
      relativePath === "link" || relativePath.startsWith("link/"))).toBe(false)

    await writeFile(join(workspace, "src", "main.ts"), "export const cleanExternal = true\n")
    await expect(page.locator(".view-lines")).toContainText("cleanExternal")
    await expect(page.getByRole("status").filter({ hasText: "외부 변경을 불러왔습니다." }))
      .toBeVisible()
    await replaceEditorText(page, "const dirtyBuffer = true\n")
    await page.getByRole("button", { name: "main.ts 이름 변경", exact: true }).click()
    await page.getByLabel("새 이름").fill("dirty.ts")
    await page.getByLabel("새 이름").press("Enter")
    await expect(page.getByRole("alert").filter({ hasText: "저장하지 않은 파일" })).toBeVisible()
    await page.getByRole("button", { name: "취소" }).click()
    await page.getByRole("button", { name: "main.ts 휴지통으로 이동", exact: true }).click()
    await page.getByRole("dialog").getByRole("button", { name: "휴지통으로 이동", exact: true }).click()
    await expect(page.getByRole("alert").filter({ hasText: "저장하지 않은 파일" })).toBeVisible()
    await page.getByRole("button", { name: "취소" }).click()
    await writeFile(join(workspace, "src", "main.ts"), "export const external = true\n")

    // Then: the dirty buffer remains visible behind a conflict banner and disk is not overwritten.
    await expect(page.getByRole("alert").filter({ hasText: "외부 변경과 충돌" })).toBeVisible()
    await expect(page.locator(".view-lines")).toContainText("dirtyBuffer")
    expect(await readFile(join(workspace, "src", "main.ts"), "utf8")).toContain("external")
    await page.screenshot({ path: join(evidenceRoot, "task-9-workspace-file-management-error.png") })
    page.once("dialog", (dialog) => void dialog.accept())
    await page.getByRole("button", { name: "다시 불러오기" }).click()
    await expect(page.getByRole("button", { name: "저장", exact: true })).toBeDisabled()
    await page.evaluate(() => {
      const state = globalThis as typeof globalThis & {
        stopWorkspaceEventCapture?: () => void
      }
      state.stopWorkspaceEventCapture?.()
    })
  } finally {
    await closeWorkspaceApp(app)
  }
})
