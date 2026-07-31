import { expect, test } from "@playwright/test";
import { launchElectron } from "./helpers/electron-app.js";

test("reuses the wiki-only view and the same course header in wiki and practice", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo);

  try {
    await fixture.page.getByRole("button", { name: "위키로 이어보기" }).click();

    const wikiShell = fixture.page.locator(".course-wiki-app.app-shell");
    const wikiHeader = fixture.page.locator(".course-workspace-header.spring-wiki-header");
    await expect(wikiShell).toBeVisible();
    await expect(wikiHeader).toBeVisible();
    await expect(fixture.page.locator(".book-toc.spring-wiki-toc")).toBeVisible();
    await expect(fixture.page.locator(".reading-canvas.spring-wiki-canvas")).toBeVisible();
    await expect(fixture.page.locator(".learning-page.spring-learning-page")).toBeVisible();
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
    await expect(fixture.page.getByText("내 문서", { exact: true })).toHaveCount(0);
    await expect(fixture.page.getByRole("button", { name: /내 문서로 복사/u })).toHaveCount(0);

    const firstCodeBlock = fixture.page.locator(".course-code-block").first();
    await expect(firstCodeBlock).toBeVisible();
    await expect(firstCodeBlock.locator(".course-code-language")).toBeVisible();
    await expect(
      firstCodeBlock.getByRole("button", { name: /코드 복사/u }),
    ).toBeVisible();

    await fixture.page
      .getByRole("tablist", { name: "문서 상태" })
      .getByRole("tab", { name: "편집" })
      .click();
    await expect(fixture.page.getByLabel("문서 제목")).toBeVisible();
    await expect(fixture.page.getByLabel("문서 삭제")).toHaveCount(0);

    await fixture.page
      .getByRole("tablist", { name: "작업공간 모드" })
      .getByRole("tab", { name: "학습" })
      .click();
    await expect(fixture.page.getByTestId("practice-screen")).toBeVisible();
    const practiceHeader = fixture.page.locator(".course-workspace-header.practice-header");
    await expect(practiceHeader).toBeVisible();
    await expect(practiceHeader).toHaveClass(/app-header/u);
  } finally {
    await fixture.close();
  }
});

test("renders Markdown inside tables, lists, inline code, highlighted code, and copy controls", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo);

  try {
    await fixture.page.getByRole("button", { name: "위키로 이어보기" }).click();
    await fixture.page
      .locator('.spring-wiki-toc input[type="file"]')
      .setInputFiles({
        name: "markdown-rendering.md",
        mimeType: "text/markdown",
        buffer: Buffer.from([
          "# Markdown 렌더링",
          "`StudyEntity`를 작성합니다.",
          "- Entity 생성",
          "- Repository 생성",
          "1. Controller 작성",
          "2. Service 작성",
          "",
          "| 패키지 | 담당하는 책임 |",
          "| --- | --- |",
          "| `controller` | HTTP 요청을 받고 응답을 반환합니다. |",
          "| **service** | 기능을 처리하는 순서와 규칙을 담당합니다. |",
          "",
          "```java",
          "@Entity",
          "public class StudyEntity {",
          '    private String title = "Spring";',
          "}",
          "```",
        ].join("\n")),
      });

    await expect(
      fixture.page.getByRole("heading", { name: "Markdown 렌더링" }),
    ).toBeVisible();
    await expect(fixture.page.locator(".course-inline-code").first()).toHaveText("StudyEntity");
    await expect(fixture.page.locator(".course-list.unordered > li")).toHaveCount(2);
    await expect(fixture.page.locator(".course-list.ordered > li")).toHaveCount(2);

    const table = fixture.page.locator(".wiki-table-block table");
    await expect(table.locator("tbody tr").first().locator(".course-inline-code"))
      .toHaveText("controller");
    await expect(table.locator("tbody tr").nth(1).locator("strong"))
      .toHaveText("service");
    await expect(table).not.toContainText("`controller`");

    const codeBlock = fixture.page.locator(".course-code-block.language-java");
    await expect(codeBlock).toBeVisible();
    await expect(codeBlock.locator(".course-code-language")).toHaveText("JAVA");
    await expect(codeBlock.locator(".syntax-token.keyword")).toContainText("public");
    await expect(
      codeBlock.getByRole("button", { name: "JAVA 코드 복사" }),
    ).toBeVisible();
  } finally {
    await fixture.close();
  }
});
