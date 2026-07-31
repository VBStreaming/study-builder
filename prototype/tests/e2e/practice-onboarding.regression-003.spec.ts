import { expect, test } from "@playwright/test"
import { launchElectron } from "./helpers/electron-app.js"

test("shows a real workspace onboarding state before practice content", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo)

  try {
    await fixture.page.getByRole("button", { name: "학습 모드 열기" }).click()

    await expect(
      fixture.page.getByRole("heading", { name: "실습할 폴더를 먼저 선택하세요." }),
    ).toBeVisible()
    await expect(fixture.page.locator(".practice-body")).toHaveCount(0)
    await expect(fixture.page.locator(".practice-welcome")).not.toContainText("Controller에서 요청 받기")
    await expect(fixture.page.locator(".practice-welcome")).not.toContainText(/테스트 결과 ·/u)
    await expect(
      fixture.page.getByRole("textbox", { name: "프로젝트 파일 검색" }),
    ).toBeDisabled()

    await fixture.page.getByRole("button", { name: "작업공간 폴더 선택" }).click()
    await expect(fixture.page.getByText("연결된 폴더 없음")).toHaveCount(0)
    await expect(
      fixture.page.getByRole("button", { name: "Spring Boot 환경 만들기" }),
    ).toBeVisible()
  } finally {
    await fixture.close()
  }
})
