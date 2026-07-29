import { mkdir, readFile, stat, writeFile } from "node:fs/promises"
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
    page.getByLabel("프로젝트 파일 트리").getByRole("button", { name: "main.ts" }),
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
  app.process().kill("SIGKILL")
}

test("creates renames edits saves and moves entries to OS trash", async ({}, testInfo) => {
  // Given: a real Electron window with a picker-derived temporary workspace and injected OS Trash.
  const { app, page, workspace, trash } = await launchWorkspace(testInfo)
  try {
    // When: the user creates and saves a file, creates and renames a folder, then confirms trash.
    await page.getByRole("button", { name: "새 파일" }).click()
    await page.getByLabel("상대 경로").fill("src/NewFile.ts")
    await page.getByRole("button", { name: "파일 만들기" }).click()
    const tree = page.getByLabel("프로젝트 파일 트리")
    await expect(tree.getByRole("button", { name: "NewFile.ts" })).toBeVisible()
    await replaceEditorText(page, "export const changed = true\n")
    await page.getByRole("button", { name: "저장", exact: true }).click()
    await expect(page.getByRole("status").filter({ hasText: "파일을 저장했습니다." })).toBeVisible()
    await expect.poll(() => readFile(join(workspace, "src", "NewFile.ts"), "utf8"))
      .toBe("export const changed = true\n")

    await page.getByRole("button", { name: "새 폴더" }).click()
    await page.getByLabel("상대 경로").fill("notes")
    await page.getByRole("button", { name: "폴더 만들기" }).click()
    await tree.getByRole("button", { name: "notes" }).click()
    await page.getByRole("button", { name: "이름 변경" }).click()
    await page.getByLabel("상대 경로").fill("notes-renamed")
    await page.getByRole("dialog").getByRole("button", { name: "이름 변경", exact: true }).click()
    await expect(tree.getByRole("button", { name: "notes-renamed" })).toBeVisible()
    expect((await stat(join(trash, "notes"))).isDirectory()).toBe(true)

    await tree.getByRole("button", { name: "NewFile.ts" }).click()
    await page.getByRole("button", { name: "이름 변경" }).click()
    await page.getByLabel("상대 경로").fill("src/Renamed.ts")
    await page.getByRole("dialog").getByRole("button", { name: "이름 변경", exact: true }).click()
    await page.getByRole("button", { name: "휴지통으로 이동" }).click()
    await page.getByRole("button", { name: "취소" }).click()
    expect(await readFile(join(workspace, "src", "Renamed.ts"), "utf8")).toContain("changed")
    await page.getByRole("button", { name: "휴지통으로 이동" }).click()
    await page.getByRole("dialog").getByRole("button", { name: "휴지통으로 이동", exact: true }).click()

    // Then: no permanent delete occurs and the responsive file tree remains visible at 1024px.
    await expect(tree.getByRole("button", { name: "Renamed.ts" })).toHaveCount(0)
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
    const tree = page.getByLabel("프로젝트 파일 트리")
    await tree.getByRole("button", { name: "main.ts" }).click()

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

    await writeFile(join(workspace, "src", "main.ts"), "export const cleanExternal = true\n")
    await expect(page.locator(".view-lines")).toContainText("cleanExternal")
    await expect(page.getByRole("status").filter({ hasText: "외부 변경을 불러왔습니다." }))
      .toBeVisible()
    await replaceEditorText(page, "const dirtyBuffer = true\n")
    await tree.getByRole("button", { name: "main.ts" }).click()
    await page.getByRole("button", { name: "이름 변경" }).click()
    await page.getByLabel("상대 경로").fill("src/dirty.ts")
    await page.getByRole("dialog").getByRole("button", { name: "이름 변경", exact: true }).click()
    await expect(page.getByRole("alert").filter({ hasText: "저장하지 않은 파일" })).toBeVisible()
    await page.getByRole("button", { name: "취소" }).click()
    await page.getByRole("button", { name: "휴지통으로 이동" }).click()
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
  } finally {
    await closeWorkspaceApp(app)
  }
})
