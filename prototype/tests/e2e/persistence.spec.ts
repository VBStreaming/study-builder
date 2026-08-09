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

test("persists wiki CRUD and rejects stale writes across restart", async ({}, testInfo) => {
  test.setTimeout(90_000);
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
    const wikiSearch = page.getByLabel("책에서 검색");
    await page.keyboard.press("Meta+k");
    await expect(wikiSearch).toBeFocused();
    await wikiSearch.fill("___검색결과없음_9F31___");
    await expect(page.getByText("제목과 본문에서 일치하는 내용이 없습니다.")).toBeVisible();
    await wikiSearch.fill("");

    await expect(page.getByLabel("읽기 또는 편집 모드")).toHaveCount(0);
    const updated = await page.evaluate(async () => {
      const course = await window.studyBuilder?.wiki.get({ documentId: "spring-chapter-00" });
      if (!course?.ok) return course;
      const forbidden = await window.studyBuilder?.wiki.update({
        documentId: course.value.document.id,
        expectedRevision: course.value.revision,
        title: "강의 원문을 덮어쓰면 안 됩니다",
        blocks: course.value.document.blocks,
      });
      const created = await window.studyBuilder?.wiki.create({
        bookId: "spring",
        title: "Controller CRUD 검증",
        blocks: [{ id: "persisted_block", type: "paragraph", content: "재시작 뒤에도 남는 본문" }],
      });
      if (!created?.ok) return created;
      const personal = await window.studyBuilder?.wiki.update({
        documentId: created.value.document.id,
        expectedRevision: created.value.revision,
        title: created.value.document.title,
        blocks: created.value.document.blocks,
      });
      if (!personal?.ok) return personal;
      const state = await window.studyBuilder?.appState.get();
      if (!state?.ok) return state;
      await window.studyBuilder?.appState.update({
        expectedRevision: state.value.revision,
        patch: { screen: "spring-wiki", mode: "wiki", page: personal.value.document.id },
      });
      return { forbidden: forbidden?.ok ? null : forbidden?.error.code };
    });
    expect(updated).toEqual({ forbidden: "PERMISSION_DENIED" });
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
    const crud = await page.evaluate(async () => {
      const created = await window.studyBuilder?.wiki.create({
        bookId: "spring",
        title: "삭제할 문서",
        blocks: [{ id: "crud_block", type: "paragraph", content: "CRUD 삭제 검증" }],
      });
      if (!created?.ok) return created;
      const listedBefore = await window.studyBuilder?.wiki.list({ bookId: "spring" });
      const removed = await window.studyBuilder?.wiki.remove({
        documentId: created.value.document.id,
        expectedRevision: created.value.revision,
        confirmed: true,
      });
      const listedAfter = await window.studyBuilder?.wiki.list({ bookId: "spring" });
      const listed = await window.studyBuilder?.wiki.list({ bookId: "spring" });
      const currentItem = listed?.ok
        ? listed.value.find((item) => item.title === "Controller CRUD 검증")
        : undefined;
      if (currentItem === undefined) return { error: "personal-document-not-found" };
      const current = await window.studyBuilder?.wiki.get({
        documentId: currentItem.id,
      });
      if (!current?.ok) return current;
      const failed = await window.studyBuilder?.wiki.update({
        documentId: current.value.document.id,
        expectedRevision: current.value.revision + 10,
        title: "덮어쓰면 안 되는 제목",
        blocks: current.value.document.blocks,
      });
      const after = await window.studyBuilder?.wiki.get({
        documentId: current.value.document.id,
      });
      return {
        createdWasListed: listedBefore?.ok && listedBefore.value.some((item) => item.id === created.value.document.id),
        removed: removed?.ok ?? false,
        absentAfterRemove: listedAfter?.ok && listedAfter.value.every((item) => item.id !== created.value.document.id),
        failure: failed?.ok ? null : failed?.error.code,
        title: after?.ok ? after.value.document.title : null,
      };
    });
    expect(crud).toEqual({
      createdWasListed: true,
      removed: true,
      absentAfterRemove: true,
      failure: "CONFLICT",
      title: "Controller CRUD 검증",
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
    await expect(
      page.getByRole("heading", { name: "Controller CRUD 검증" }),
    ).toBeVisible();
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
