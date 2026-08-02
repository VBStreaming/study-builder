import { createHash } from "node:crypto";
import { chmod, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { _electron as electron, expect, test } from "@playwright/test";
import type { Page, TestInfo } from "@playwright/test";
import type {} from "../../src/electron-api.d.ts";
import { closeApp, startFakeProvider } from "./assistant-fixture";
import { markPracticeWorkspace } from "./helpers/practice-template";

const projectRoot = fileURLToPath(new URL("../..", import.meta.url));
const mainPath = join(projectRoot, "dist/electron/main.mjs");
const evidenceRoot = resolve(
  projectRoot,
  process.env["EVIDENCE_DIR"] ?? "../.omo/evidence/task-13-state",
);
const proposal =
  '원인을 확인했습니다.<study-builder-proposal>{"relativePath":"PostController.java","baseRevision":0,"replacement":"@PostMapping(\\"/posts\\")\\n"}</study-builder-proposal>';

async function createWorkspace(testInfo: TestInfo) {
  const workspace = testInfo.outputPath("workspace");
  await mkdir(workspace, { recursive: true });
  await writeFile(join(workspace, "PostController.java"), '@PostMapping("/post")\n');
  await writeFile(
    join(workspace, "gradlew"),
    [
      "#!/bin/sh",
      "if [ -f .hold-run ]; then",
      "  while [ -f .hold-run ]; do sleep 0.05; done",
      "fi",
      "if grep -q '\"/posts\"' PostController.java; then",
      "  printf 'PostControllerTest passed\\n'",
      "  exit 0",
      "fi",
      "printf 'PostControllerTest failed\\n'",
      "exit 1",
      "",
    ].join("\n"),
  );
  await chmod(join(workspace, "gradlew"), 0o755);
  await markPracticeWorkspace(workspace);
  return workspace;
}

async function launch(testInfo: TestInfo, workspace: string) {
  const app = await electron.launch({
    args: [mainPath, `--user-data-dir=${testInfo.outputPath("user-data")}`],
    cwd: projectRoot,
    env: {
      ...process.env,
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_WORKSPACE: workspace,
    },
  });
  return { app, page: await app.firstWindow() };
}

async function configureProvider(page: Page, baseUrl: string) {
  await page.getByRole("button", { name: "AI 제공자 설정" }).click();
  await page.getByLabel("제공자 이름").fill("Learning flow fixture");
  await page.getByLabel("유형").selectOption("openai-compatible")
  await page.getByLabel("Base URL").fill(baseUrl);
  await page.getByLabel("모델").fill("fixture-model");
  await page.getByLabel("API 키").fill("learning-flow-key");
  await page.getByRole("button", { name: "추가", exact: true }).last().click();
  await expect(page.getByText("Learning flow fixture", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "제공자 설정 닫기" }).click();
}

async function observeState(
  page: Page,
  attribute: "agent" | "environment" | "run",
  terminal: string,
) {
  return page.evaluate(
    ({ attributeName, terminalValue }) =>
      new Promise<string[]>((resolveHistory) => {
        const strip = document.querySelector("[data-testid='practice-screen']");
        if (!(strip instanceof HTMLElement)) {
          resolveHistory([]);
          return;
        }
        const key = `${attributeName}State`;
        const history: string[] = [];
        const record = () => {
          const value = strip.dataset[key];
          if (value && history.at(-1) !== value) history.push(value);
          if (value === terminalValue) {
            observer.disconnect();
            resolveHistory(history);
          }
        };
        const observer = new MutationObserver(record);
        observer.observe(strip, { attributes: true });
        record();
      }),
    { attributeName: attribute, terminalValue: terminal },
  );
}

async function diskHash(workspace: string) {
  const content = await readFile(join(workspace, "PostController.java"));
  return createHash("sha256").update(content).digest("hex");
}

async function openLearning(page: Page) {
  await page.getByRole("button", { name: "위키로 이어보기" }).click();
  await expect(
    page
      .getByRole("tablist", { name: "작업공간 모드" })
      .getByRole("tab", { name: "위키" }),
  ).toHaveAttribute("aria-selected", "true");
  await page
    .getByRole("tablist", { name: "작업공간 모드" })
    .getByRole("tab", { name: "학습" })
    .click();
  await expect(page.getByTestId("practice-screen")).toBeVisible();
}

test("completes the documented 15-step learning flow", async ({}, testInfo) => {
  // Given: a real Electron app, local gradlew workspace, and local streaming provider.
  const workspace = await createWorkspace(testInfo);
  const fake = await startFakeProvider(proposal);
  const { app, page } = await launch(testInfo, workspace);
  const visibleOrder: string[] = ["wiki"];
  try {
    await openLearning(page);
    visibleOrder.push("folder-required");
    await expect(page.getByText("실습 폴더 선택")).toBeVisible();
    const environmentHistory = observeState(page, "environment", "ready");

    // When: the user detects and prepares the project without skipping environment states.
    await page.getByRole("button", { name: "작업공간 폴더 선택" }).click();
    expect(await environmentHistory).toEqual([
      "empty",
      "detected",
      "preparing",
      "ready",
    ]);
    visibleOrder.push("detected", "preparing", "learning-ready", "file-opened");
    await page
      .getByRole("tree", { name: "프로젝트 파일 트리" })
      .getByRole("button", { name: "PostController.java", exact: true })
      .click();
    await expect(
      page
        .getByRole("region", { name: "코드 작업공간" })
        .getByRole("button", { name: "PostController.java", exact: true }),
    ).toBeVisible();
    await configureProvider(page, fake.baseUrl);
    const before = await page.evaluate(async () => {
      const result = await window.studyBuilder?.appState.get();
      return result?.ok ? result.value.state : null;
    });
    const diskBeforeApply = await diskHash(workspace);

    await page.getByRole("button", { name: "테스트 실행" }).last().click();
    await expect(page.getByTestId("practice-screen")).toHaveAttribute(
      "data-run-state",
      "awaitingApproval",
    );
    visibleOrder.push("command-approval");
    const failedRunHistory = observeState(page, "run", "failed");
    await page.getByRole("button", { name: "실행", exact: true }).click();
    expect(await failedRunHistory).toEqual([
      "awaitingApproval",
      "running",
      "failed",
    ]);
    visibleOrder.push("running", "failed-agent-closed");
    await expect(page.getByText("테스트 결과 · 실패")).toBeVisible();
    await expect(page.getByTestId("practice-screen")).toHaveAttribute(
      "data-agent-state",
      "closed",
    );

    await page.getByRole("button", { name: "AI와 원인 찾기" }).click();
    const hintHistory = observeState(page, "agent", "hint");
    await page.getByRole("button", { name: /확인하고 질문 보내기/ }).click();
    expect(await hintHistory).toEqual(["summary", "hint"]);
    visibleOrder.push("agent-hint");
    await page.getByRole("button", { name: /수정안 검토/ }).click();
    await expect(page.getByTestId("practice-screen")).toHaveAttribute(
      "data-agent-state",
      "diffReview",
    );
    visibleOrder.push("diff-review");

    await page.getByRole("button", { name: "적용", exact: true }).click();
    await expect(page.getByLabel("수정됨").first()).toBeVisible();
    expect(await diskHash(workspace)).toBe(diskBeforeApply);
    await page.getByRole("button", { name: "저장", exact: true }).click();
    await expect(page.getByLabel("수정됨")).toHaveCount(0);
    const diskAfterSave = await diskHash(workspace);
    expect(diskAfterSave).not.toBe(diskBeforeApply);

    await page.getByRole("button", { name: "테스트 다시 실행" }).click();
    const passedRunHistory = observeState(page, "run", "passed");
    await page.getByRole("button", { name: "실행", exact: true }).click();
    expect(await passedRunHistory).toEqual([
      "awaitingApproval",
      "running",
      "passed",
    ]);
    visibleOrder.push("retest-running", "passed");
    await page.getByRole("button", { name: /노트로 저장/ }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    visibleOrder.push("note-preview");
    await page.getByRole("button", { name: "위키에 적용" }).click();
    await expect(page.getByText("실습에서 확인한 내용")).toBeVisible();
    await expect.poll(async () =>
      page.evaluate(async () => {
        const result = await window.studyBuilder?.appState.get();
        return result?.ok ? result.value.state["screen"] : null;
      }),
    ).toBe("spring-wiki");
    visibleOrder.push("wiki-note-saved");

    // Then: all durable context is stable and every visible state occurred in order.
    const after = await page.evaluate(async () => {
      const result = await window.studyBuilder?.appState.get();
      return result?.ok ? result.value.state : null;
    });
    expect(after).toMatchObject({
      screen: "spring-wiki",
      mode: "wiki",
      book: before?.["book"],
      page: before?.["page"],
      workspace: before?.["workspace"],
      file: before?.["file"],
      layout: before?.["layout"],
      run: { status: "passed" },
    });
    expect(visibleOrder).toEqual([
      "wiki",
      "folder-required",
      "detected",
      "preparing",
      "learning-ready",
      "file-opened",
      "command-approval",
      "running",
      "failed-agent-closed",
      "agent-hint",
      "diff-review",
      "retest-running",
      "passed",
      "note-preview",
      "wiki-note-saved",
    ]);
    await mkdir(evidenceRoot, { recursive: true });
    await writeFile(
      join(evidenceRoot, "task-13-learning-flow-states.json"),
      JSON.stringify(
        {
          visibleOrder,
          environmentHistory: await environmentHistory,
          diskBeforeApply,
          diskAfterSave,
          before,
          after,
        },
        null,
        2,
      ),
    );
    await page.screenshot({
      path: join(evidenceRoot, "task-13-learning-flow.png"),
      fullPage: true,
    });
  } finally {
    const dirtyMarker = page.getByLabel("수정됨");
    if (await dirtyMarker.count()) {
      await page.getByRole("button", { name: "저장", exact: true }).click();
      await expect(dirtyMarker).toHaveCount(0);
    }
    await closeApp(app);
    await fake.close();
  }
});

test("blocks skipped approvals and preserves dirty state", async ({}, testInfo) => {
  // Given: a connected real Electron workspace and a provider that keeps streaming.
  const workspace = await createWorkspace(testInfo);
  const fake = await startFakeProvider(proposal, { keepOpen: true });
  const { app, page } = await launch(testInfo, workspace);
  try {
    await openLearning(page);
    await page.getByRole("button", { name: "작업공간 폴더 선택" }).click();
    await page
      .getByRole("tree", { name: "프로젝트 파일 트리" })
      .getByRole("button", { name: "PostController.java", exact: true })
      .click();
    await configureProvider(page, fake.baseUrl);
    const diskBefore = await diskHash(workspace);
    const editor = page.getByRole("textbox", { name: /PostController.java 코드 편집기/ });

    // When: a dirty buffer tries to skip editor Save and leave the workspace.
    await editor.focus();
    await editor.press("Meta+A");
    await page.keyboard.insertText('@PostMapping("/forbidden")\n');
    await page.getByRole("button", { name: "테스트 실행" }).last().click();
    await expect(page.getByText("명령 실행 승인")).toHaveCount(0);
    page.once("dialog", (dialog) => dialog.dismiss());
    await page
      .getByRole("tablist", { name: "작업공간 모드" })
      .getByRole("tab", { name: "위키" })
      .click();

    // Then: cancellation preserves the buffer, screen, file, and disk.
    await expect(page.getByTestId("practice-screen")).toBeVisible();
    await expect(editor).toHaveText(/forbidden/u);
    expect(await diskHash(workspace)).toBe(diskBefore);

    page.once("dialog", (dialog) => dialog.accept());
    await page
      .getByRole("tree", { name: "프로젝트 파일 트리" })
      .getByRole("button", { name: "gradlew", exact: true })
      .click();
    await page
      .getByRole("tree", { name: "프로젝트 파일 트리" })
      .getByRole("button", { name: "PostController.java", exact: true })
      .click();
    await writeFile(join(workspace, ".hold-run"), "");
    await page.getByRole("button", { name: "테스트 실행" }).last().click();
    await page.getByRole("button", { name: "실행", exact: true }).click();
    await expect(page.getByTestId("practice-screen")).toHaveAttribute(
      "data-run-state",
      "running",
    );
    page.once("dialog", (dialog) => dialog.dismiss());
    await page.getByRole("button", { name: "실습 폴더 변경" }).click();
    await expect(page.getByTestId("practice-screen")).toHaveAttribute(
      "data-run-state",
      "running",
    );
    await page.getByRole("button", { name: "중지" }).click();
    await rm(join(workspace, ".hold-run"));

    await page.getByRole("button", { name: "테스트 실행" }).last().click();
    await page.getByRole("button", { name: "실행", exact: true }).click();
    await expect(page.getByText("테스트 결과 · 실패")).toBeVisible();
    await page.getByRole("button", { name: "AI와 원인 찾기" }).click();
    await page.getByRole("button", { name: /확인하고 질문 보내기/ }).click();
    await expect(page.getByTestId("practice-screen")).toHaveAttribute(
      "data-agent-state",
      "summary",
    );
    page.once("dialog", (dialog) => dialog.dismiss());
    await page.getByRole("button", { name: "실습 폴더 변경" }).click();
    await expect(page.getByRole("button", { name: "응답 중지" })).toBeVisible();
    expect(await diskHash(workspace)).toBe(diskBefore);
    await mkdir(evidenceRoot, { recursive: true });
    await page.screenshot({
      path: join(evidenceRoot, "task-13-learning-flow-error.png"),
      fullPage: true,
    });
  } finally {
    const dirtyMarker = page.getByLabel("수정됨");
    if (await dirtyMarker.count()) {
      await page.getByRole("button", { name: "저장", exact: true }).click();
      await expect(dirtyMarker).toHaveCount(0);
    }
    await closeApp(app);
    await fake.close();
  }
});
