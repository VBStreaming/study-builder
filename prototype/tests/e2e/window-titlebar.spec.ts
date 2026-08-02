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
    await expect(page.getByRole("heading", { name: "Chapter 00. Spring Boot 프로젝트 생성" })).toBeVisible()
    await expect(tabs).toHaveCount(2)
    await expect(tabs.nth(1)).toContainText("Chapter 00. Spring Boot 프로젝트 생성")
    await expect(tabs.nth(1)).toHaveAttribute("aria-selected", "true")

    await tabs.first().click()
    await expect(page.getByRole("heading", { name: "오늘 이어서 배울까요?" })).toBeVisible()
    await page.getByRole("button", { name: "학습 모드 열기" }).click()
    await expect(page.getByTestId("practice-screen")).toBeVisible()
    await expect(tabs).toHaveCount(2)
    await expect(tabs.nth(1)).toContainText("Spring Boot 실습")

    await page.getByRole("button", { name: "이전 화면" }).click()
    await expect(page.getByRole("heading", { name: "Chapter 00. Spring Boot 프로젝트 생성" })).toBeVisible()
    await page.getByRole("button", { name: "다음 화면" }).click()
    await expect(page.getByTestId("practice-screen")).toBeVisible()

    await page.getByRole("button", { name: "Spring Boot 실습 탭 닫기" }).click()
    await expect(tabs).toHaveCount(1)
    await expect(page.getByRole("heading", { name: "오늘 이어서 배울까요?" })).toBeVisible()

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

test("opens a searchable learning-book picker from the title-bar plus button", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo)
  try {
    await fixture.page.getByRole("button", { name: "학습서 새 탭 열기" }).click()
    await fixture.page.getByLabel("학습서 검색").fill("경제")
    await fixture.page.getByRole("option", { name: /경제 뉴스를 읽기 위한 기초 경제학/ }).click()

    await expect(
      fixture.page.getByTestId("window-titlebar").getByRole("tab", { name: "기초 경제학" }),
    ).toBeVisible()
    await expect(fixture.page.getByRole("heading", { name: "03-2. 기준금리" })).toBeVisible()
  } finally {
    await fixture.close()
  }
})
