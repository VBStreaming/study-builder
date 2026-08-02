import { expect, test } from "@playwright/test"
import { startFakeProvider } from "./assistant-fixture.js"
import { launchElectron } from "./helpers/electron-app.js"

test("answers a real selection from the persisted wiki with confirmed context", async ({}, testInfo) => {
  const fake = await startFakeProvider("### 설명\n\n기준금리는 **시장 금리의 출발점**입니다.")
  const fixture = await launchElectron(testInfo)
  try {
    const page = fixture.page
    await page.getByRole("button", { name: "AI 제공자 설정" }).click()
    await page.getByLabel("제공자 이름").fill("Wiki fixture")
    await page.getByLabel("유형").selectOption("openai-compatible")
    await page.getByLabel("Base URL").fill(fake.baseUrl)
    await page.getByLabel("모델").fill("fixture-model")
    await page.getByLabel("API 키").fill("fixture-secret")
    await page.getByRole("button", { name: "추가", exact: true }).last().click()
    await expect(page.getByText("Wiki fixture", { exact: true })).toBeVisible()
    await page.getByRole("button", { name: "제공자 설정 닫기" }).click()

    await page.locator(".library-item").filter({ hasText: "기초 경제학" }).getByRole("button").click()
    const paragraph = page.locator(".course-content-section").first()
    await paragraph.evaluate((element) => {
      const range = document.createRange()
      range.selectNodeContents(element.querySelector("p") ?? element)
      const selection = window.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(range)
      element.dispatchEvent(new MouseEvent("mouseup", { bubbles: true }))
    })

    await page.getByRole("button", { name: "질문하기" }).click()
    await page.getByLabel("이 문장에서 질문하기").fill("왜 출발점이라고 하나요?")
    await page.getByRole("button", { name: "전송 문맥 확인" }).click()
    await expect(page.getByText("AI Provider로 전송할 문맥")).toBeVisible()
    await page.getByRole("button", { name: "질문 보내기" }).click()
    await expect(page.getByRole("heading", { name: "설명" })).toBeVisible()
    expect(fake.receipts).toHaveLength(1)
    expect(fake.receipts[0]?.content).toContain("왜 출발점이라고 하나요?")
    expect(fake.receipts[0]?.content).toContain("economics-inflation")
  } finally {
    await fixture.close()
    await fake.close()
  }
})
