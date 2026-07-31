import { expect, test } from "@playwright/test"
import { launchElectron } from "./helpers/electron-app.js"

test("starts with the complete hierarchical Studymate curriculum and no fake history", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo)

  try {
    await expect(fixture.page.locator(".library-item")).toHaveCount(2)
    await expect(
      fixture.page.getByText("SpringBoot를 이용한 백엔드 서비스 만들기", { exact: true }).first(),
    ).toBeVisible()
    await fixture.page
      .locator(".library-item")
      .filter({ hasText: "경제 뉴스를 읽기 위한 기초 경제학" })
      .getByRole("button")
      .click()
    await expect(
      fixture.page.getByRole("heading", { name: "03-2. 기준금리" }),
    ).toBeVisible()
    await expect(fixture.page.getByLabel("목차 검색")).toBeVisible()
    await expect(
      fixture.page.getByRole("button", { name: "질문", exact: true }),
    ).toBeVisible()
    await expect(fixture.page.getByText("04. 환율", { exact: true })).toBeVisible()
    await expect(fixture.page.getByText("학습", { exact: true })).toHaveCount(0)
    await fixture.page.screenshot({
      path: testInfo.outputPath("economics-wiki-reader.png"),
    })
    await fixture.page.getByRole("button", { name: "홈으로" }).click()
    await expect(
      fixture.page.getByText("경제 뉴스를 읽기 위한 기초 경제학", { exact: true }).first(),
    ).toBeVisible()
    await expect(fixture.page.locator(".recent-list > button")).toHaveCount(0)
    await expect(fixture.page.getByText("아직 학습 기록이 없습니다.")).toBeVisible()
    await expect(
      fixture.page.getByRole("progressbar", {
        name: "SpringBoot를 이용한 백엔드 서비스 만들기 진행률",
      }).first(),
    ).toHaveAttribute("aria-valuenow", "0")

    await fixture.page
      .locator(".library-item")
      .filter({ hasText: "SpringBoot를 이용한 백엔드 서비스 만들기" })
      .getByRole("button")
      .click()
    await expect(
      fixture.page.getByRole("navigation", { name: "책의 장과 페이지" }).locator(".chapter-toggle"),
    ).toHaveCount(7)
    await fixture.page.getByRole("button", {
      name: "06. JWT와 Spring Security",
      exact: true,
    }).click()
    await expect(
      fixture.page.getByRole("heading", { name: "Chapter 06. JWT와 Spring Security" }),
    ).toBeVisible()
    await expect(fixture.page.getByRole("heading", { name: "인증과 인가" })).toBeVisible()
    await fixture.page.getByRole("button", {
      name: "06. JWT와 Spring Security",
      exact: true,
    }).click()
    await expect(
      fixture.page
        .getByRole("navigation", { name: "책의 장과 페이지" })
        .getByRole("button", { name: "06-1. 인증·인가·Filter·JWT", exact: true }),
    ).toBeVisible()
    await fixture.page.screenshot({
      path: testInfo.outputPath("complete-course-reader.png"),
    })
  } finally {
    await fixture.close()
  }
})
