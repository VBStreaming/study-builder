import { expect, test } from "@playwright/test"
import { launchElectron } from "./helpers/electron-app.js"

test("keeps the shared economics wiki view free of unsupported actions", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo)

  try {
    const dialogs: string[] = []
    fixture.page.on("dialog", async (dialog) => {
      dialogs.push(dialog.message())
      await dialog.dismiss()
    })
    await fixture.page
      .locator(".library-item")
      .filter({ hasText: "경제 뉴스를 읽기 위한 기초 경제학" })
      .getByRole("button")
      .click()

    await expect(fixture.page.getByRole("button", { name: "수정 기록" })).toHaveCount(0)

    await fixture.page.getByRole("button", { name: "질문", exact: true }).click()
    await expect.poll(() => dialogs.at(-1)).toBe("본문에서 궁금한 문장을 먼저 드래그해 선택해 주세요.")
    await expect(fixture.page.getByLabel("선택 문장 질문 패널")).toHaveCount(0)
    await expect(fixture.page.getByRole("button", { name: "본문에 추가" })).toHaveCount(0)
    await expect(fixture.page.getByRole("button", { name: "내 노트로 저장" })).toHaveCount(0)
    await expect(fixture.page.getByRole("button", { name: "문제로 만들기" })).toHaveCount(0)
    await expect(fixture.page.getByRole("tab", { name: "학습", exact: true })).toHaveCount(0)

    await fixture.page.setViewportSize({ width: 1024, height: 768 })
    await expect.poll(() => fixture.page.evaluate(() => document.body.scrollWidth)).toBe(1024)
  } finally {
    await fixture.close()
  }
})
