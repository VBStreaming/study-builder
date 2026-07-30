import { chmod, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { expect, test } from "@playwright/test"
import type { Page, TestInfo } from "@playwright/test"
import { launchElectron } from "./helpers/electron-app"

async function openPractice(page: Page): Promise<void> {
  await page.getByRole("button", { name: "위키로 이어보기" }).click()
  await page
    .getByRole("tablist", { name: "작업공간 모드" })
    .getByRole("tab", { name: "학습" })
    .click()
  await page.getByRole("button", { name: "작업공간 폴더 선택" }).click()
  await expect(page.getByTestId("practice-screen")).toHaveAttribute(
    "data-environment-state",
    "ready",
  )
}

async function launchEditor(testInfo: TestInfo) {
  return launchElectron(testInfo, {
    prepare: async ({ workspace }) => {
      await writeFile(join(workspace, "PostController.java"), "class PostController {}\n")
      await writeFile(join(workspace, "PostService.java"), "class PostService {}\n")
      await writeFile(join(workspace, "README.md"), "# Study workspace\n")
      await writeFile(join(workspace, "gradlew"), "#!/bin/sh\nexit 0\n")
      await chmod(join(workspace, "gradlew"), 0o755)
    },
  })
}

test("stacks open files and preserves each unsaved buffer", async ({}, testInfo) => {
  const fixture = await launchEditor(testInfo)
  try {
    await openPractice(fixture.page)
    const tree = fixture.page.getByRole("navigation", { name: "프로젝트 파일 트리" })
    const tabs = fixture.page.getByRole("tablist", { name: "열린 파일" })

    await tree.getByRole("button", { name: "PostService.java" }).click()
    await tree.getByRole("button", { name: "README.md" }).click()

    await expect(tabs.getByRole("tab")).toHaveCount(3)
    await expect(tabs.getByRole("tab").nth(0)).toHaveAccessibleName(/PostController.java/u)
    await expect(tabs.getByRole("tab").nth(1)).toHaveAccessibleName(/PostService.java/u)
    await expect(tabs.getByRole("tab").nth(2)).toHaveAccessibleName(/README.md/u)

    const readme = fixture.page.getByRole("textbox", { name: /README.md 코드 편집기/u })
    await readme.focus()
    await readme.press("Meta+A")
    await fixture.page.keyboard.insertText("# Changed but not saved\n")
    await expect(tabs.getByRole("tab", { name: /README.md, 수정됨/u })).toBeVisible()

    await tabs.getByRole("tab", { name: /PostController.java/u }).click()
    await tabs.getByRole("tab", { name: /README.md/u }).click()
    await expect(readme).toHaveText(/Changed but not saved/u)

    await fixture.page.getByRole("button", { name: "PostService.java 탭 닫기" }).click()
    await expect(tabs.getByRole("tab")).toHaveCount(2)

    fixture.page.once("dialog", (dialog) => dialog.dismiss())
    await fixture.page.getByRole("button", { name: "README.md 탭 닫기" }).click()
    await expect(tabs.getByRole("tab", { name: /README.md/u })).toBeVisible()

    fixture.page.once("dialog", (dialog) => dialog.accept())
    await fixture.page.getByRole("button", { name: "README.md 탭 닫기" }).click()
    await expect(tabs.getByRole("tab")).toHaveCount(1)
    await expect(tabs.getByRole("tab", { name: /PostController.java/u })).toHaveAttribute(
      "aria-selected",
      "true",
    )
  } finally {
    await fixture.close()
  }
})

test("supports keyboard navigation and keyboard tab closing", async ({}, testInfo) => {
  const fixture = await launchEditor(testInfo)
  try {
    await openPractice(fixture.page)
    const tree = fixture.page.getByRole("navigation", { name: "프로젝트 파일 트리" })
    const tabs = fixture.page.getByRole("tablist", { name: "열린 파일" })

    await tree.getByRole("button", { name: "PostService.java" }).click()
    await tree.getByRole("button", { name: "README.md" }).click()

    const readmeTab = tabs.getByRole("tab", { name: /README.md/u })
    await readmeTab.focus()
    await readmeTab.press("ArrowLeft")
    await expect(tabs.getByRole("tab", { name: /PostService.java/u })).toHaveAttribute(
      "aria-selected",
      "true",
    )
    await fixture.page.keyboard.press("Delete")
    await expect(tabs.getByRole("tab", { name: /PostService.java/u })).toHaveCount(0)
    const nextTab = tabs.getByRole("tab", { name: /README.md/u })
    await expect(nextTab).toHaveAttribute("aria-selected", "true")
    await expect(nextTab).toBeFocused()
  } finally {
    await fixture.close()
  }
})
