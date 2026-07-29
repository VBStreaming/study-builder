import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { createServer, type ViteDevServer } from "vite";

const projectRoot = fileURLToPath(new URL("../..", import.meta.url));
const evidenceRoot = join(projectRoot, ".omo/evidence/task-7-review");
let server: ViteDevServer;
let baseUrl = "";

test.use({ channel: "chrome" });

test.beforeAll(async () => {
  server = await createServer({
    root: projectRoot,
    server: { host: "127.0.0.1", port: 0 },
  });
  await server.listen();
  const url = server.resolvedUrls?.local[0];
  if (url === undefined) throw new Error("Vite did not expose a local URL");
  baseUrl = url;
});

test.afterAll(async () => {
  await server.close();
});

test("browser fallback keeps preview cancel local and saves one approved note", async ({ page }) => {
  // Given
  await page.goto(baseUrl);
  await expect(
    page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
  ).toBeVisible();
  expect(await page.evaluate(() => "studyBuilder" in window)).toBe(false);
  await page.getByRole("button", { name: "위키로 이어보기" }).click();
  await page
    .getByRole("tablist", { name: "작업공간 모드" })
    .getByRole("tab", { name: "학습" })
    .click();
  await page.getByRole("button", { name: "테스트 실행" }).last().click();
  await page.getByRole("button", { name: "실행", exact: true }).click();
  await expect(page.getByText("테스트 결과 · 실패")).toBeVisible();
  await page.getByRole("button", { name: "AI와 원인 찾기" }).click();
  await page.getByRole("button", { name: /수정안 검토/ }).click();
  await page.getByRole("button", { name: "적용", exact: true }).click();
  await page.getByRole("button", { name: "테스트 다시 실행" }).click();
  await page.getByRole("button", { name: "실행", exact: true }).click();
  await expect(page.getByText("테스트 결과 · 통과")).toBeVisible();

  // When
  await page.getByRole("button", { name: "이번 오류를 노트로 저장" }).click();
  await page.getByRole("button", { name: "취소", exact: true }).click();

  // Then
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("실습에서 확인한 내용")).toHaveCount(0);
  await page.getByRole("button", { name: "이번 오류를 노트로 저장" }).click();
  await page.getByRole("button", { name: "위키에 적용" }).click();
  await expect(page.getByText("실습에서 확인한 내용")).toHaveCount(1);
  await page.locator(".saved-practice-note").screenshot({
    path: join(evidenceRoot, "browser-fallback-note.png"),
  });
});
