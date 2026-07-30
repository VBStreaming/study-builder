import { expect, test } from "@playwright/test"
import { closeApp, launchAssistant } from "./assistant-fixture.js"
import { launchElectron } from "./helpers/electron-app.js"

test("keeps compact chapter navigation readable and progress truthful", async ({}, testInfo) => {
  test.setTimeout(60_000)
  const fixture = await launchElectron(testInfo)

  try {
    await fixture.page.getByRole("button", { name: "학습 모드 열기" }).click()
    await fixture.page.getByRole("button", { name: "작업공간 폴더 선택" }).click()
    fixture.page.once("dialog", (dialog) => dialog.accept())
    await fixture.page.getByRole("button", { name: "Spring Boot 환경 만들기" }).click()
    await expect(fixture.page.getByText("환경 준비됨").first()).toBeVisible()
    await fixture.page.getByRole("button", { name: "닫기", exact: true }).click()

    await fixture.page
      .getByRole("tablist", { name: "집중 모드" })
      .getByRole("tab", { name: "가이드" })
      .click()
    const firstStep = fixture.page.getByRole("button", {
      name: "01. 환경과 프로젝트 · 현재",
    })
    await expect(firstStep).toBeVisible()
    await expect(firstStep.locator(".step-copy")).toBeHidden()
    await firstStep.hover()
    await expect(firstStep).toHaveCSS("min-height", "44px")
    await fixture.page.screenshot({
      path: testInfo.outputPath("compact-guide-navigation.png"),
    })

    await fixture.page.getByRole("button", { name: "07. JWT와 Security · 대기" }).click()
    await expect(fixture.page.locator(".practice-step-list button.complete")).toHaveCount(0)
    await expect(fixture.page.getByText("이번 챕터 목차")).toBeVisible()
    await expect(fixture.page.locator(".guide-outline li")).toHaveCount(4)
    await fixture.page.getByRole("button", { name: "전체 설명 보기" }).click()
    await expect(
      fixture.page.getByRole("heading", { name: "Chapter 06. JWT와 Spring Security" }),
    ).toBeVisible()
    await expect(fixture.page.locator(".spring-document-outline a").first()).toBeVisible()
  } finally {
    await fixture.close()
  }
})

test("renders assistant Markdown as structured text without horizontal overflow", async ({}, testInfo) => {
  test.setTimeout(60_000)
  const response = [
    "### 원인",
    "",
    "현재 테스트는 **실패하지 않았습니다**.",
    "",
    "1. `11111` 줄을 삭제합니다.",
    "2. 파일을 저장합니다.",
    "3. Gradle 테스트를 다시 실행합니다.",
  ].join("\n")
  const running = await launchAssistant(testInfo, response)

  try {
    await running.page.getByRole("button", { name: "현재 오류 도움 열기" }).click()
    await running.page.getByRole("button", { name: /이 문맥으로 질문하기/u }).click()
    const answer = running.page.getByLabel("AI 응답")
    await expect(answer.getByRole("heading", { name: "원인" })).toBeVisible()
    await expect(running.page.getByText("응답 받는 중")).toBeVisible()
    await expect(running.page.getByText("응답 완료")).toBeVisible()
    await expect(answer.locator("strong")).toHaveText("실패하지 않았습니다")
    await expect(answer.locator("ol > li")).toHaveCount(3)
    await expect(answer.locator("ol > li").last()).toHaveText("Gradle 테스트를 다시 실행합니다.")
    await expect(answer).not.toContainText("**")
    await expect(answer.locator("code").first()).toHaveText("11111")
    expect(
      await running.page.locator(".agent-context").evaluate(
        (element) => element.scrollWidth <= element.clientWidth,
      ),
    ).toBe(true)
    await running.page.screenshot({
      path: testInfo.outputPath("assistant-markdown.png"),
    })
  } finally {
    await closeApp(running.app)
    await running.fake.close()
  }
})
