import { expect, test } from "@playwright/test"
import { launchElectron } from "./helpers/electron-app.js"

test("does not report unsupported economics wiki actions as completed", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo)

  try {
    await fixture.page
      .locator(".library-item")
      .filter({ hasText: "경제 뉴스를 읽기 위한 기초 경제학" })
      .getByRole("button")
      .click()

    await fixture.page.getByRole("button", { name: "수정 기록" }).click()
    await expect(
      fixture.page.getByRole("status").filter({ hasText: "아직 수정 기록이 없습니다." }),
    ).toBeVisible()

    await fixture.page.getByRole("button", { name: "질문", exact: true }).click()
    await fixture.page.getByRole("button", { name: "예시 질문 사용" }).click()
    await fixture.page.getByRole("button", { name: "예시 답변 보기" }).click()
    await expect(fixture.page.getByRole("button", { name: "본문에 추가" })).toBeVisible()
    await expect(fixture.page.getByRole("button", { name: "내 노트로 저장" })).toHaveCount(0)
    await expect(fixture.page.getByRole("button", { name: "문제로 만들기" })).toHaveCount(0)

    await fixture.page.setViewportSize({ width: 1024, height: 768 })
    await expect.poll(() => fixture.page.evaluate(() => document.body.scrollWidth)).toBe(1024)
  } finally {
    await fixture.close()
  }
})
