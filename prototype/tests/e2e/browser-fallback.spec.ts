import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { createServer, type ViteDevServer } from "vite";

const projectRoot = fileURLToPath(new URL("../..", import.meta.url));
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

test("browser fallback keeps command approval local and reports desktop-only execution", async ({ page }) => {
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
  await expect(page.getByText("실행 파일")).toBeVisible();

  // When
  await page.getByRole("button", { name: "실행", exact: true }).click();

  // Then
  await expect(page.getByText("테스트 결과 · 실패")).toBeVisible();
  await expect(
    page.getByText("데스크톱 앱에서만 터미널을 실행할 수 있습니다."),
  ).toBeVisible();
});
