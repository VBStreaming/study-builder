import { expect, test } from "@playwright/test";
import { launchElectron } from "./helpers/electron-app.js";

test("uses the shared wiki reader layout for the Spring course", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo);

  try {
    await fixture.page.getByRole("button", { name: "위키로 이어보기" }).click();

    const shell = fixture.page.locator(".spring-wiki-shell");
    await expect(shell).toBeVisible();
    await expect(fixture.page.getByLabel("책에서 검색")).toBeVisible();
    await expect(fixture.page.getByLabel("목차 검색")).toBeVisible();
    await expect(
      fixture.page.getByRole("navigation", { name: "학습서 도구" }),
    ).toBeVisible();
    await expect(
      fixture.page.getByRole("navigation", { name: "책의 장과 페이지" }),
    ).toBeVisible();
    await expect(
      fixture.page.getByRole("heading", {
        name: "Chapter 00. Spring Boot 프로젝트 생성",
      }),
    ).toBeVisible();

    await fixture.page.getByRole("button", { name: "목차 접기" }).click();
    await expect(shell).toHaveClass(/toc-collapsed/u);
    await expect(fixture.page.getByLabel("접힌 학습서 목차")).toBeVisible();
    await fixture.page.getByRole("button", { name: "목차 펼치기" }).click();
    await expect(shell).not.toHaveClass(/toc-collapsed/u);

    await fixture.page.getByLabel("목차 검색").fill("JWT");
    const jwtResult = fixture.page
      .locator(".spring-document-search-result")
      .filter({ hasText: "Chapter 06. JWT와 Spring Security" });
    await expect(jwtResult).toBeVisible();
    await jwtResult.click();
    await expect(
      fixture.page.getByRole("heading", {
        name: "Chapter 06. JWT와 Spring Security",
      }),
    ).toBeVisible();

    await expect(
      fixture.page
        .getByRole("tablist", { name: "작업공간 모드" })
        .getByRole("tab", { name: "위키" }),
    ).toHaveAttribute("aria-selected", "true");
  } finally {
    await fixture.close();
  }
});
