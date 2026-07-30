import { expect, test } from "@playwright/test"
import { launchElectron } from "./helpers/electron-app"

test("stacks and restores opened application surfaces in the custom title bar", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo)
  const { page } = fixture
  try {
    const titleBar = page.getByTestId("window-titlebar")
    const tabs = titleBar.getByRole("tab")

    await expect(titleBar).toBeVisible()
    await expect(tabs).toHaveCount(1)
    await expect(tabs.first()).toHaveText("홈")
    await expect(tabs.first()).toHaveAttribute("aria-selected", "true")

    await page.getByRole("button", { name: "위키로 이어보기" }).click()
    await expect(page.getByRole("heading", { name: "Chapter 00. Spring Boot 시작과 프로젝트 생성" })).toBeVisible()
    await expect(tabs).toHaveCount(2)
    await expect(tabs.nth(1)).toContainText("Chapter 00. Spring Boot 시작과 프로젝트 생성")
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true")

    await tabs.first().click()
    await expect(page.getByRole("heading", { name: "오늘 이어서 배울까요?" })).toBeVisible()
    await page.getByRole("button", { name: "학습 모드 열기" }).click()
    await expect(page.getByTestId("practice-screen")).toBeVisible()
    await expect(tabs).toHaveCount(3)
    await expect(tabs.nth(2)).toContainText("Spring Boot 실습")
    await tabs.nth(2).dragTo(tabs.nth(1))
    await expect(tabs.nth(1)).toContainText("Spring Boot 실습")
    await expect(tabs.nth(2)).toContainText("Chapter 00. Spring Boot 시작과 프로젝트 생성")

    await page.getByRole("button", { name: "이전 화면" }).click()
    await expect(page.getByRole("heading", { name: "오늘 이어서 배울까요?" })).toBeVisible()
    await page.getByRole("button", { name: "다음 화면" }).click()
    await expect(page.getByTestId("practice-screen")).toBeVisible()

    await page.getByRole("button", { name: "Spring Boot 실습 탭 닫기" }).click()
    await expect(tabs).toHaveCount(2)
    await expect(page.getByRole("heading", { name: "Chapter 00. Spring Boot 시작과 프로젝트 생성" })).toBeVisible()

    const dragRegion = await titleBar.evaluate((element) =>
      getComputedStyle(element).getPropertyValue("-webkit-app-region"),
    )
    expect(dragRegion).toBe("drag")
  } finally {
    const receipt = await fixture.close()
    expect(receipt).toEqual({ processExited: true, rootRemoved: true, leakedProcessIds: [] })
    expect(fixture.errors).toEqual([])
  }
})

test("creates a real wiki document from the title-bar plus button", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo)
  try {
    await fixture.page.getByRole("button", { name: "새 위키 문서 탭 열기" }).click()

    await expect(fixture.page.getByLabel("문서 제목")).toHaveValue("새 문서")
    await expect(
      fixture.page.getByTestId("window-titlebar").getByRole("tab", { name: "새 문서" }),
    ).toBeVisible()
  } finally {
    await fixture.close()
  }
})
