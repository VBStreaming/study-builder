import { expect, test } from "@playwright/test"
import { launchElectron } from "./helpers/electron-app.js"

test("starts with the real seven-chapter Studymate curriculum and no fake history", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo)

  try {
    await expect(fixture.page.locator(".library-item")).toHaveCount(1)
    await expect(
      fixture.page.getByText("SpringBoot를 이용한 백엔드 서비스 만들기", { exact: true }).first(),
    ).toBeVisible()
    await expect(fixture.page.getByText("경제 뉴스를 읽기 위한 기초 경제학")).toHaveCount(0)
    await expect(fixture.page.locator(".recent-list > button")).toHaveCount(0)
    await expect(fixture.page.getByText("아직 학습 기록이 없습니다.")).toBeVisible()
    await expect(
      fixture.page.getByRole("progressbar", {
        name: "SpringBoot를 이용한 백엔드 서비스 만들기 진행률",
      }).first(),
    ).toHaveAttribute("aria-valuenow", "0")

    await fixture.page.locator(".library-main").click()
    await expect(fixture.page.locator(".spring-document-list button")).toHaveCount(7)
    await fixture.page.getByRole("button", { name: "Chapter 06. JWT와 Spring Security" }).click()
    await expect(
      fixture.page.getByRole("heading", { name: "Chapter 06. JWT와 Spring Security" }),
    ).toBeVisible()
    await expect(fixture.page.getByRole("button", { name: "출처 1개" })).toBeEnabled()
  } finally {
    await fixture.close()
  }
})
