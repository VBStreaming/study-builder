import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { chmod, mkdir, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { _electron as electron, expect, test } from "@playwright/test";
import type {} from "../../src/electron-api.d.ts";
import { markPracticeWorkspace } from "./helpers/practice-template";

const projectRoot = fileURLToPath(new URL("../..", import.meta.url));
const mainPath = join(projectRoot, "dist/electron/main.mjs");
const evidenceRoot = join(projectRoot, ".omo/evidence/task-7");
const fakeServers: Array<ReturnType<typeof createServer>> = [];

async function startFakeAssistant() {
  const server = createServer((request, response) => {
    let body = "";
    request.setEncoding("utf8");
    request.on("data", (chunk: string) => {
      body += chunk;
    });
    request.on("end", () => {
      const requestBody = JSON.parse(body) as {
        readonly messages: readonly { readonly content: string }[];
      };
      const snapshot = JSON.parse(
        requestBody.messages.at(-1)?.content ?? "{}",
      ) as {
        readonly selectedFile?: {
          readonly relativePath?: string;
          readonly revision?: number;
          readonly content?: string;
        };
      };
      const file = snapshot.selectedFile;
      const proposal = JSON.stringify({
        relativePath: file?.relativePath ?? "PostController.java",
        baseRevision: file?.revision ?? 0,
        replacement: file?.content?.replace("/post", "/posts") ?? "",
      });
      response.writeHead(200, { "content-type": "text/event-stream" });
      response.end(
        `data: ${JSON.stringify({
          choices: [{
            delta: {
              content: `수정안을 확인하세요.<study-builder-proposal>${proposal}</study-builder-proposal>`,
            },
          }],
        })}\n\ndata: [DONE]\n\n`,
      );
    });
  });
  fakeServers.push(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("fake assistant address unavailable");
  }
  return `http://127.0.0.1:${address.port}`;
}

test.afterEach(async () => {
  await Promise.all(fakeServers.splice(0).map((server) => {
    server.closeAllConnections();
    return new Promise<void>((resolve) => server.close(() => resolve()));
  }));
});

async function configureAssistant(
  page: Awaited<ReturnType<Awaited<ReturnType<typeof launch>>["firstWindow"]>>,
  baseUrl: string,
) {
  await page.getByRole("button", { name: "AI 제공자 설정" }).click();
  await page.getByLabel("제공자 이름").fill("Persistence fixture");
  await page.getByLabel("유형").selectOption("openai-compatible")
  await page.getByLabel("Base URL").fill(baseUrl);
  await page.getByLabel("모델").fill("fixture-model");
  await page.getByLabel("API 키").fill("fixture-key");
  await page.getByRole("button", { name: "추가", exact: true }).last().click();
  await page.getByRole("button", { name: "제공자 설정 닫기" }).click();
}

function launch(userData: string, failWrites = false, workspace?: string) {
  return electron.launch({
    args: [mainPath, `--user-data-dir=${userData}`],
    cwd: projectRoot,
    env: {
      ...process.env,
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_FAIL_WRITES: failWrites ? "1" : "0",
      ...(workspace === undefined
        ? {}
        : { STUDY_BUILDER_TEST_WORKSPACE: workspace }),
    },
  });
}

async function createTerminalWorkspace(root: string) {
  await mkdir(root, { recursive: true });
  await writeFile(
    join(root, "gradlew"),
    "#!/bin/sh\ncount_file=\"$PWD/.terminal-run-count\"\ncount=$(cat \"$count_file\" 2>/dev/null || printf 0)\ncount=$((count + 1))\nprintf '%s' \"$count\" > \"$count_file\"\nprintf 'PostControllerTest run %s\\n' \"$count\"\n[ \"$count\" -gt 1 ]\n",
  );
  await chmod(join(root, "gradlew"), 0o755);
  await writeFile(
    join(root, "PostController.java"),
    '@PostMapping("/post")\n',
  );
  await markPracticeWorkspace(root);
  return root;
}

test("persists wiki CRUD and protects unsaved edits across restart", async ({}, testInfo) => {
  // Given
  const userData = testInfo.outputPath("user-data");
  let app = await launch(userData);

  try {
    const page = await app.firstWindow();
    await expect(
      page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "위키로 이어보기" }).click();
    await expect(
      page.getByRole("heading", {
        name: "Chapter 00. Spring Boot 프로젝트 생성",
      }),
    ).toBeVisible();
    const wikiSearch = page.locator(".spring-wiki-shell").getByLabel("책에서 검색");
    await page.keyboard.press("Meta+k");
    await expect(wikiSearch).toBeFocused();
    await wikiSearch.fill("없는 문서");
    await expect(page.getByText("제목과 본문에서 일치하는 내용이 없습니다.")).toBeVisible();
    await wikiSearch.fill("");

    // When: the read-only course page is copied and a dirty navigation is cancelled.
    await page.getByRole("button", { name: "내 문서로 복사" }).click();
    await expect(page.getByLabel("문서 제목")).toBeVisible();
    await page.getByLabel("문서 제목").fill("Controller CRUD 검증");
    await page.getByLabel("블록 내용").first().fill("재시작 뒤에도 남는 본문");
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("저장되었습니다.");
    await page.getByLabel("문서 제목").fill("저장되지 않은 제목");
    page.once("dialog", (dialog) => dialog.dismiss());
    await page
      .getByRole("navigation", { name: "책의 장과 페이지" })
      .getByRole("button", { name: "코스 안내", exact: true })
      .click();

    // Then: the draft remains visible instead of being silently discarded.
    await expect(page.getByLabel("문서 제목")).toHaveValue("저장되지 않은 제목");
    await page.getByLabel("문서 제목").fill("Controller CRUD 검증");
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("저장되었습니다.");
  } finally {
    await app.close();
  }

  app = await launch(userData);
  try {
    const page = await app.firstWindow();

    // When: the real Electron process starts again with the same userData.
    await expect(
      page.getByRole("heading", { name: "Controller CRUD 검증" }),
    ).toBeVisible();
    await expect(page.getByText("재시작 뒤에도 남는 본문")).toBeVisible();
    await expect(
      page.getByText("HTTP 요청이 Controller 메서드에 연결되는 원리"),
    ).toHaveCount(0);
    await page
      .getByTestId("study-builder-content")
      .getByRole("button", { name: "새 위키 문서", exact: true })
      .click();
    await page.getByLabel("문서 제목").fill("삭제할 문서");
    await page.getByLabel("블록 내용").fill("CRUD 삭제 검증");
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await expect(page.getByRole("status")).toContainText("저장되었습니다.");
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByLabel("문서 삭제").click();

    // Then: create/update/delete are observable, and a stale write changes nothing.
    await expect(
      page.getByRole("button", { name: "삭제할 문서", exact: true }),
    ).toHaveCount(0);
    const stale = await page.evaluate(async () => {
      const current = await window.studyBuilder?.wiki.get({
        documentId: "spring-chapter-00",
      });
      if (!current?.ok) return current;
      const failed = await window.studyBuilder?.wiki.update({
        documentId: current.value.document.id,
        expectedRevision: current.value.revision + 10,
        title: "덮어쓰면 안 되는 제목",
        blocks: current.value.document.blocks,
      });
      const after = await window.studyBuilder?.wiki.get({
        documentId: "spring-chapter-00",
      });
      return {
        failure: failed?.ok ? null : failed?.error.code,
        title: after?.ok ? after.value.document.title : null,
      };
    });
    expect(stale).toEqual({
      failure: "CONFLICT",
      title: "Chapter 00. Spring Boot 프로젝트 생성",
    });
    await page.screenshot({
      path: join(evidenceRoot, "wiki-crud-restart.png"),
      fullPage: true,
    });
  } finally {
    await app.close();
  }

  app = await launch(userData);
  try {
    const page = await app.firstWindow();

    // Then: the rejected stale write did not alter disk or restored UI.
    await page.getByRole("button", {
      name: "Controller CRUD 검증",
      exact: true,
    }).click();
    await expect(
      page.getByRole("heading", { name: "Controller CRUD 검증" }),
    ).toBeVisible();
  } finally {
    await app.close();
  }
});

test("imports a user-selected Markdown file and restores its blocks", async ({}, testInfo) => {
  const userData = testInfo.outputPath("user-data");
  let app = await launch(userData);

  try {
    const page = await app.firstWindow();
    await page.getByRole("button", { name: "위키로 이어보기" }).click();
    await expect(page.getByLabel("Markdown 가져오기")).toBeVisible();
    const importInput = page.locator('input[type="file"][accept=".md,text/markdown"]');
    await importInput.setInputFiles({
      name: "not-markdown.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("text"),
    });
    await expect(page.getByRole("status")).toHaveText(
      "1MB 이하의 Markdown(.md) 파일만 가져올 수 있습니다.",
    );
    await importInput.setInputFiles({
      name: "too-large.md",
      mimeType: "text/markdown",
      buffer: Buffer.alloc(1024 * 1024 + 1, "a"),
    });
    await expect(page.getByRole("status")).toHaveText(
      "1MB 이하의 Markdown(.md) 파일만 가져올 수 있습니다.",
    );
    await importInput.setInputFiles({
      name: "invalid.md",
      mimeType: "text/markdown",
      buffer: Buffer.from([0xff]),
    });
    await expect(page.getByRole("status")).toHaveText(
      "Markdown 파일을 읽지 못했습니다.",
    );
    await importInput.setInputFiles({
      name: "real-notes.md",
      mimeType: "text/markdown",
      buffer: Buffer.from(
        "# 실제 노트\n\n## 확인할 내용\n사용자가 고른 파일입니다.\n\n" +
        "```ts\nconst real = true\n```\n\n" +
        "| 이름 | 값 |\n| --- | --- |\n| Spring | Boot |\n\n" +
        "[Spring 문서](https://spring.io/projects/spring-boot)",
      ),
    });
    await expect(page.getByRole("status")).toHaveText("Markdown 문서를 가져왔습니다.");
    await expect(page.getByRole("heading", { name: "실제 노트" })).toBeVisible();
    await expect(page.getByRole("link", { name: "확인할 내용" })).toBeVisible();
    await expect(page.getByText("const real = true")).toBeVisible();
    await expect(page.getByRole("cell", { name: "Boot" })).toBeVisible();
    await page.getByLabel("출처 1개").click();
    await page.getByRole("button", { name: "URL 복사" }).click();
    await expect(page.getByText("출처 URL을 복사했습니다.")).toBeVisible();

    await page
      .getByRole("tablist", { name: "문서 상태" })
      .getByRole("tab", { name: "편집" })
      .click();
    await page.getByLabel("표 2행 2열").fill("Boot 3");
    await page.getByRole("button", { name: "행 추가" }).click();
    await page.getByRole("button", { name: "열 추가" }).click();
    await page.getByLabel("출처 제목").fill("Spring Boot 공식 문서");
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await page
      .getByRole("tablist", { name: "문서 상태" })
      .getByRole("tab", { name: "읽기" })
      .click();
    await expect(page.getByRole("cell", { name: "Boot 3" })).toBeVisible();
    await expect(page.getByText("Spring Boot 공식 문서")).toBeVisible();
  } finally {
    await app.close();
  }

  app = await launch(userData);
  try {
    const page = await app.firstWindow();
    await expect(page.getByRole("heading", { name: "실제 노트" })).toBeVisible();
    await expect(page.getByText("사용자가 고른 파일입니다.")).toBeVisible();
    await expect(page.getByRole("cell", { name: "Boot 3" })).toBeVisible();
    await expect(page.getByText("Spring Boot 공식 문서")).toBeVisible();
  } finally {
    await app.close();
  }
});

test("cancel saves nothing and confirm persists one practice note", async ({}, testInfo) => {
  // Given
  const userData = testInfo.outputPath("user-data");
  const workspace = await createTerminalWorkspace(testInfo.outputPath("workspace"));
  const providerUrl = await startFakeAssistant();
  let app = await launch(userData, false, workspace);

  try {
    const page = await app.firstWindow();
    await expect(
      page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "위키로 이어보기" }).click();
    await page
      .getByRole("tablist", { name: "작업공간 모드" })
      .getByRole("tab", { name: "학습" })
      .click();
    await expect(page.getByTestId("practice-screen")).toBeVisible();
    await page.getByRole("button", { name: "작업공간 폴더 선택" }).click();
    await page
      .getByRole("tree", { name: "프로젝트 파일 트리" })
      .getByRole("button", { name: "PostController.java", exact: true })
      .click();
    await configureAssistant(page, providerUrl);
    await page
      .getByRole("separator", { name: "실습 목록 너비 조절" })
      .press("ArrowRight");
    await expect.poll(async () =>
      page.evaluate(async () => {
        const state = await window.studyBuilder?.appState.get();
        const layout = state?.ok ? state.value.state["layout"] : null;
        return (
          typeof layout === "object"
          && layout !== null
          && !Array.isArray(layout)
          && "navigationWidth" in layout
          && typeof layout["navigationWidth"] === "number"
        );
      }),
    ).toBe(true);
    await page.getByRole("button", { name: "테스트 실행" }).last().click();
    await page.getByRole("button", { name: "실행", exact: true }).click();
    await expect(page.getByText("테스트 결과 · 실패")).toBeVisible();
    await page.getByRole("button", { name: "AI와 원인 찾기" }).click();
    await page.getByRole("button", { name: "확인하고 질문 보내기" }).click();
    await page.getByRole("button", { name: /수정안 검토/ }).click();
    await page.getByRole("button", { name: "적용", exact: true }).click();
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await page.getByRole("button", { name: "테스트 다시 실행" }).click();
    await page.getByRole("button", { name: "실행", exact: true }).click();
    await expect(page.getByText("테스트 결과 · 통과")).toBeVisible();
    await expect.poll(async () =>
      page.evaluate(async () => {
        const state = await window.studyBuilder?.appState.get();
        const run = state?.ok ? state.value.state["run"] : null;
        return typeof run === "object" && run !== null && "status" in run
          ? run["status"]
          : null;
      }),
    ).toBe("passed");
    await expect.poll(async () =>
      page.evaluate(async () => {
        const state = await window.studyBuilder?.appState.get();
        return state?.ok ? state.value.state["run"] : null;
      }),
    ).not.toBeNull();
    const countNotes = () =>
      page.evaluate(async () => {
        const result = await window.studyBuilder?.wiki.get({
          documentId: "spring-chapter-00",
        });
        return result?.ok
          ? result.value.document.blocks.filter((block) =>
              block.id.startsWith("practice-note-"),
            ).length
          : -1;
      });
    const before = await countNotes();

    // When: the Save-to-Wiki preview is cancelled.
    await page
      .getByRole("button", { name: /노트로 저장/ })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "취소", exact: true }).click();

    // Then: cancellation mutates nothing; one confirmation creates one note.
    expect(await countNotes()).toBe(before);
    await page
      .getByRole("button", { name: /노트로 저장/ })
      .click();
    await page.getByRole("button", { name: "위키에 적용" }).click();
    await expect(page.getByText("실습에서 확인한 내용")).toBeVisible();
    expect(await countNotes()).toBe(before + 1);
    await page.screenshot({
      path: join(evidenceRoot, "practice-note-confirmed.png"),
      fullPage: true,
    });
  } finally {
    await app.close();
  }

  app = await launch(userData, false, workspace);
  try {
    const page = await app.firstWindow();

    // Then: note, position, layout, and bounded run summary survive restart.
    await expect(page.getByText("실습에서 확인한 내용")).toBeVisible();
    const restored = await page.evaluate(async () => {
      const result = await window.studyBuilder?.appState.get();
      return result?.ok ? result.value.state : null;
    });
    expect(restored).toMatchObject({
      screen: "spring-wiki",
      book: "spring",
      page: "spring-chapter-00",
      mode: "wiki",
      step: 1,
      layout: { navigationWidth: expect.any(Number) },
      run: {
        commandLabel: "Studymate tests",
        status: "passed",
        summary: expect.stringContaining("PostControllerTest run 2"),
      },
    });
  } finally {
    await app.close();
  }
});

test("failed note and app-state writes preserve UI and disk across restart", async ({}, testInfo) => {
  // Given
  const userData = testInfo.outputPath("user-data");
  const workspace = await createTerminalWorkspace(testInfo.outputPath("workspace"));
  const providerUrl = await startFakeAssistant();
  let app = await launch(userData, false, workspace);
  try {
    const page = await app.firstWindow();
    await expect(
      page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "학습 모드 열기" }).click();
    await expect(page.getByTestId("practice-screen")).toBeVisible();
    await page.getByRole("button", { name: "작업공간 폴더 선택" }).click();
    await expect(page.getByTestId("practice-screen")).toHaveAttribute(
      "data-environment-state",
      "ready",
    );
    await page
      .getByRole("tree", { name: "프로젝트 파일 트리" })
      .getByRole("button", { name: "PostController.java", exact: true })
      .click();
    await configureAssistant(page, providerUrl);
    await page.getByRole("button", { name: "테스트 실행" }).last().press("Enter");
    await page.getByRole("button", { name: "실행", exact: true }).click();
    await expect(page.getByText("테스트 결과 · 실패")).toBeVisible();
    await page.getByRole("button", { name: "AI와 원인 찾기" }).click();
    await page.getByRole("button", { name: "확인하고 질문 보내기" }).click();
    await page.getByRole("button", { name: /수정안 검토/ }).click();
    await page.getByRole("button", { name: "적용", exact: true }).click();
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await page.getByRole("button", { name: "테스트 다시 실행" }).click();
    await page.getByRole("button", { name: "실행", exact: true }).click();
    await expect(page.getByText("테스트 결과 · 통과")).toBeVisible();
    await expect.poll(async () =>
      page.evaluate(async () => {
        const state = await window.studyBuilder?.appState.get();
        const run = state?.ok ? state.value.state["run"] : null;
        return typeof run === "object" && run !== null && "status" in run
          ? run["status"]
          : null;
      }),
    ).toBe("passed");
  } finally {
    await app.close();
  }

  app = await launch(userData, true, workspace);
  try {
    const page = await app.firstWindow();
    await expect(page.getByTestId("practice-screen")).toBeVisible();
    await page.getByRole("button", { name: "작업공간 폴더 선택" }).click();
    await expect(page.getByText("테스트 결과 · 통과")).toBeVisible();

    // When: a confirmed practice note reaches the injected atomic-write failure.
    await page.getByRole("button", { name: /노트로 저장/ }).click();
    await page.getByRole("button", { name: "위키에 적용" }).click();

    // Then: the preview and user state remain, and a mode write also fails closed.
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
      "미리보기 내용은 그대로 남아 있습니다.",
    );
    const noteCount = await page.evaluate(async () => {
      const result = await window.studyBuilder?.wiki.get({
        documentId: "spring-chapter-00",
      });
      return result?.ok
        ? result.value.document.blocks.filter((block) =>
            block.id.startsWith("practice-note-"),
          ).length
        : -1;
    });
    expect(noteCount).toBe(0);
    await page.getByRole("button", { name: "취소", exact: true }).click();
    page.once("dialog", (dialog) => dialog.dismiss());
    await page
      .getByRole("tablist", { name: "작업공간 모드" })
      .getByRole("tab", { name: "위키" })
      .click();
    await expect(page.getByTestId("practice-screen")).toBeVisible();
    await expect(page.locator(".app-operation-error")).toContainText(
      "파일 작업에 실패했습니다.",
    );
    await page.screenshot({
      path: join(evidenceRoot, "failed-persistence-preserves-ui.png"),
      fullPage: true,
    });
    await expect(page.getByLabel("수정됨")).toHaveCount(0);
  } finally {
    await app.close();
  }

  app = await launch(userData);
  try {
    const page = await app.firstWindow();

    // Then: restart restores the last successful run without the failed note.
    await expect(page.getByTestId("practice-screen")).toBeVisible();
    const persisted = await page.evaluate(async () => {
      const state = await window.studyBuilder?.appState.get();
      const wiki = await window.studyBuilder?.wiki.get({
        documentId: "spring-chapter-00",
      });
      return {
        run: state?.ok ? state.value.state["run"] : "unavailable",
        notes: wiki?.ok
          ? wiki.value.document.blocks.filter((block) =>
              block.id.startsWith("practice-note-"),
            ).length
          : -1,
      };
    });
    expect(persisted).toMatchObject({
      run: { status: "passed" },
      notes: 0,
    });
  } finally {
    await app.close();
  }
});
