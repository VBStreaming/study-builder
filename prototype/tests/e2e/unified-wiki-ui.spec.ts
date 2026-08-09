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

    await expect(fixture.page.getByLabel("읽기 또는 편집 모드")).toHaveCount(0);
    await expect(fixture.page.getByLabel("Markdown 가져오기")).toHaveCount(0);
    await expect(fixture.page.getByText(/^P\d+$/u)).toHaveCount(0);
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

test("renders repository course content without authoring controls", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo);

  try {
    await fixture.page.getByRole("button", { name: "위키로 이어보기" }).click();
    await expect(
      fixture.page.getByRole("heading", { name: "Chapter 00. Spring Boot 프로젝트 생성" }),
    ).toBeVisible();
    const codeBlock = fixture.page.locator(".course-code-block").first();
    await expect(codeBlock).toBeVisible();
    await expect(
      codeBlock.getByRole("button", { name: /코드 복사/u }),
    ).toBeVisible();
    await expect(fixture.page.getByRole("button", { name: "페이지 추가" })).toHaveCount(0);
  } finally {
    await fixture.close();
  }
});

test("renders wiki-only and practice-enabled books through the same wiki view", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo);

  try {
    await fixture.page
      .locator(".library-item")
      .filter({ hasText: "경제 뉴스를 읽기 위한 기초 경제학" })
      .getByRole("button")
      .click();
    await expect(fixture.page.locator(".course-wiki-app")).toBeVisible();
    await expect(fixture.page.locator(".spring-wiki-toc")).toBeVisible();
    await expect(fixture.page.getByRole("tab", { name: "학습" })).toHaveCount(0);

    await fixture.page.getByRole("button", { name: "홈으로" }).click();
    await fixture.page
      .locator(".library-item")
      .filter({ hasText: "SpringBoot를 이용한 백엔드 서비스 만들기" })
      .getByRole("button")
      .click();
    await expect(fixture.page.locator(".course-wiki-app")).toBeVisible();
    await expect(fixture.page.locator(".spring-wiki-toc")).toBeVisible();
    await expect(fixture.page.getByRole("tab", { name: "학습" })).toBeVisible();
  } finally {
    await fixture.close();
  }
});

test("edits and imports a personal wiki document through the Electron repository", async ({}, testInfo) => {
  let fixture = await launchElectron(testInfo);

  try {
    await fixture.page
      .locator(".library-item")
      .filter({ hasText: "경제 뉴스를 읽기 위한 기초 경제학" })
      .getByRole("button")
      .click();
    await expect(fixture.page.getByLabel("읽기 또는 편집 모드")).toBeVisible();
    await expect(
      fixture.page.getByRole("button", { name: "Markdown 가져오기" }),
    ).toBeVisible();

    await fixture.page.locator('input[type="file"]').setInputFiles({
      name: "개인 학습 메모.md",
      mimeType: "text/markdown",
      buffer: Buffer.from("# 개인 학습 메모\n\n직접 저장한 내용입니다.", "utf8"),
    });
    await expect(
      fixture.page.getByRole("heading", { name: "개인 학습 메모" }),
    ).toBeVisible();
    await expect(fixture.page.getByText("직접 저장한 내용입니다.")).toBeVisible();

    await fixture.page.getByRole("button", { name: "편집", exact: true }).click();
    await fixture.page.getByLabel("문서 제목").fill("수정한 개인 학습 메모");
    await fixture.page
      .getByLabel("블록 내용")
      .last()
      .fill("편집 후에도 실제 저장소에 남는 내용입니다.");
    await fixture.page.getByRole("button", { name: "저장", exact: true }).click();
    await expect(fixture.page.getByText("저장되었습니다.")).toBeVisible();
    const readButton = fixture.page.getByRole("button", { name: "읽기", exact: true });
    await readButton.click();
    await expect(readButton).toHaveClass(/active/u);
    await expect(fixture.page.locator(".spring-wiki-editor")).toHaveCount(0);
    await expect(
      fixture.page.getByRole("heading", { name: "수정한 개인 학습 메모" }),
    ).toBeVisible();
    await expect(
      fixture.page.getByText("편집 후에도 실제 저장소에 남는 내용입니다."),
    ).toBeVisible();

    const sandbox = {
      root: fixture.root,
      userData: fixture.userData,
      workspace: fixture.workspace,
      trash: fixture.trash,
    };
    await fixture.close({ removeRoot: false });
    fixture = await launchElectron(testInfo, { sandbox });
    await expect(
      fixture.page.getByRole("heading", { name: "수정한 개인 학습 메모" }),
    ).toBeVisible();
    await expect(
      fixture.page.getByText("편집 후에도 실제 저장소에 남는 내용입니다."),
    ).toBeVisible();
  } finally {
    await fixture.close();
  }
});
