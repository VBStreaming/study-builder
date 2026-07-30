import { _electron as electron, expect, test } from "@playwright/test"
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"

const SECRET = "e2e-provider-secret-42"
const REPLACEMENT = "e2e-provider-replacement-84"
const projectRoot = fileURLToPath(new URL("../..", import.meta.url))
const mainPath = join(projectRoot, "dist/electron/main.mjs")

async function startFakeProvider() {
  const receipts: { path: string; authorized: boolean }[] = []
  const server = createServer((request, response) => {
    receipts.push({
      path: request.url ?? "",
      authorized: request.headers.authorization?.startsWith("Bearer ") === true,
    })
    response.writeHead(200, { "content-type": "text/event-stream" })
    response.end("data: [DONE]\n\n")
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const address = server.address()
  if (address === null || typeof address === "string") {
    throw new Error("Local test server did not expose a TCP address")
  }
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    receipts,
    close: () =>
      new Promise<void>((resolve) => server.close(() => resolve())),
  }
}

async function launch(userData: string, encryptionAvailable = true) {
  const application = await electron.launch({
    args: [mainPath, `--user-data-dir=${userData}`],
    cwd: projectRoot,
    env: {
      ...process.env,
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_DISABLE_ENCRYPTION: encryptionAvailable ? "0" : "1",
    },
  })
  return { application, window: await application.firstWindow() }
}

async function openSettings(window: Awaited<ReturnType<typeof launch>>["window"]) {
  const settings = window.getByRole("button", { name: "AI 제공자 설정" })
  const learning = window.getByRole("button", { name: "학습 모드 열기" })
  await expect(settings.or(learning)).toBeVisible()
  if (await learning.isVisible()) {
    await learning.click()
  }
  await settings.click()
  await expect(window.getByRole("dialog", { name: "AI 제공자" })).toBeVisible()
}

async function filesBelow(root: string): Promise<string[]> {
  const output: string[] = []
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name)
    if (entry.isDirectory()) output.push(...(await filesBelow(path)))
    else if (entry.isFile()) output.push(path)
  }
  return output
}

async function readExisting(path: string): Promise<Buffer> {
  try {
    return await readFile(path)
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return Buffer.alloc(0)
    }
    throw error
  }
}

test("adds tests defaults replaces clears and deletes an encrypted provider", async () => {
  test.setTimeout(60_000)
  // Given a real Electron app and local OpenAI-compatible server
  const userData = await mkdtemp(join(tmpdir(), "study-builder-provider-e2e-"))
  const fake = await startFakeProvider()
  const evidence = process.env["EVIDENCE_DIR"] ?? join(".omo", "evidence", "task-11")
  await mkdir(evidence, { recursive: true })
  let running = await launch(userData)

  try {
    // When a provider completes its full settings lifecycle
    await openSettings(running.window)
    await running.window.getByLabel("제공자 이름").fill("로컬 테스트")
    await running.window.getByLabel("유형").selectOption("openai-compatible")
    await running.window.getByLabel("Base URL").fill(fake.baseUrl)
    await running.window.getByLabel("모델").fill("fixture-model")
    await running.window.getByLabel("API 키").fill(SECRET)
    await running.window.getByRole("button", { name: "추가", exact: true }).last().click()
    await expect(running.window.getByText("제공자를 추가했습니다.")).toBeVisible()
    await running.window.getByRole("button", { name: "연결 테스트" }).click()
    await expect(running.window.getByText("연결 테스트에 성공했습니다.")).toBeVisible()
    await running.window.getByRole("button", { name: "기본값으로 설정" }).click()
    await expect(running.window.getByText("기본값으로 설정했습니다.")).toBeVisible()
    await running.window.screenshot({
      path: join(evidence, "task-11-provider-settings.png"),
    })
    await writeFile(
      join(evidence, "task-11-provider-receipt.json"),
      `${JSON.stringify(fake.receipts, null, 2)}\n`,
    )

    await running.application.close()
    running = await launch(userData)
    await openSettings(running.window)
    await running.window.getByRole("button", { name: /로컬 테스트/ }).click()
    await expect(running.window.getByLabel("API 키")).toHaveAttribute(
      "placeholder",
      "••••••••",
    )
    await running.window.getByLabel("API 키").fill(REPLACEMENT)
    await running.window.getByRole("button", { name: "키 교체" }).click()
    await expect(running.window.getByText("키를 교체했습니다.")).toBeVisible()
    running.window.once("dialog", (dialog) => dialog.accept())
    await running.window.getByRole("button", { name: "키 지우기" }).click()
    await expect(running.window.getByText("키를 지웠습니다.")).toBeVisible()
    running.window.once("dialog", (dialog) => dialog.accept())
    await running.window.getByRole("button", { name: "삭제" }).click()

    // Then no profile or raw key remains in renderer-visible or persisted data
    await expect(running.window.getByRole("button", { name: /로컬 테스트/ })).toHaveCount(0)
    const persisted = await Promise.all(
      (await filesBelow(userData)).map(readExisting),
    )
    expect(persisted.some((value) => value.includes(SECRET))).toBe(false)
    expect(persisted.some((value) => value.includes(REPLACEMENT))).toBe(false)
  } finally {
    await running.application.close()
    await fake.close()
    await rm(userData, { recursive: true, force: true })
  }
})

test("rejects unsafe settings and requires session-only confirmation", async () => {
  test.setTimeout(60_000)
  // Given a real Electron app with safeStorage unavailable
  const userData = await mkdtemp(join(tmpdir(), "study-builder-provider-session-"))
  const evidence = process.env["EVIDENCE_DIR"] ?? join(".omo", "evidence", "task-11")
  await mkdir(evidence, { recursive: true })
  const running = await launch(userData, false)

  try {
    await openSettings(running.window)
    await running.window.getByLabel("제공자 이름").fill("세션 테스트")
    await running.window.getByLabel("유형").selectOption("openai-compatible")
    await running.window.getByLabel("Base URL").fill("http://example.test")
    await running.window.getByLabel("모델").fill("fixture-model")
    await running.window.getByLabel("API 키").fill(SECRET)

    // When unsafe and unconfirmed persistent settings are submitted
    await running.window.getByRole("button", { name: "추가", exact: true }).last().click()
    await expect(running.window.getByText("입력값이 올바르지 않습니다.")).toBeVisible()
    await running.window.getByLabel("유형").selectOption("openai-compatible")
    await running.window.getByLabel("Base URL").fill("http://127.0.0.1:8765")
    await running.window.getByRole("button", { name: "추가", exact: true }).last().click()
    await expect(running.window.getByText("이 기능을 사용할 수 없습니다.")).toBeVisible()

    // Then explicit session-only confirmation succeeds without a key file
    await running.window.getByLabel("이 세션에서만 사용").check()
    await running.window.getByRole("button", { name: "추가", exact: true }).last().click()
    await expect(running.window.getByText("제공자를 추가했습니다.")).toBeVisible()
    await running.window.screenshot({
      path: join(evidence, "task-11-provider-settings-error.png"),
    })
    expect((await filesBelow(userData)).filter((path) => path.endsWith(".key"))).toEqual([])
    const persisted = await Promise.all(
      (await filesBelow(userData)).map(readExisting),
    )
    expect(persisted.some((value) => value.includes(SECRET))).toBe(false)
  } finally {
    await running.application.close()
    await rm(userData, { recursive: true, force: true })
  }
})

test("promotes the first remaining provider after deleting the default", async () => {
  test.setTimeout(60_000)
  // Given two saved profiles with the first selected as default
  const userData = await mkdtemp(join(tmpdir(), "study-builder-provider-default-"))
  const evidence = process.env["EVIDENCE_DIR"] ?? join(".omo", "evidence", "task-11")
  await mkdir(evidence, { recursive: true })
  let running = await launch(userData)

  try {
    await openSettings(running.window)
    for (const { name, baseUrl, model } of [
      { name: "첫 번째", baseUrl: "https://first.example.test", model: "first-model" },
      { name: "두 번째", baseUrl: "https://second.example.test", model: "second-model" },
    ] as const) {
      await running.window.getByRole("button", { name: "추가", exact: true }).first().click()
      await running.window.getByLabel("제공자 이름").fill(name)
      await running.window.getByLabel("유형").selectOption("openai-compatible")
      await running.window.getByLabel("Base URL").fill(baseUrl)
      await running.window.getByLabel("모델").fill(model)
      await running.window.getByRole("button", { name: "추가", exact: true }).last().click()
      await expect(running.window.getByText("제공자를 추가했습니다.")).toBeVisible()
    }
    await running.window.getByRole("button", { name: /첫 번째/ }).click()
    await running.window.getByRole("button", { name: "기본값으로 설정" }).click()

    // When the current default is deleted and the app restarts
    running.window.once("dialog", (dialog) => dialog.accept())
    await running.window.getByRole("button", { name: "삭제" }).click()
    await expect(running.window.getByRole("button", { name: /두 번째/ })).toContainText(
      "기본값",
    )
    await running.application.close()
    running = await launch(userData)
    await openSettings(running.window)

    // Then the first remaining profile is still the sole default
    await expect(running.window.getByRole("button", { name: /두 번째/ })).toContainText(
      "기본값",
    )
    await expect(running.window.getByRole("button", { name: /첫 번째/ })).toHaveCount(0)
    await running.window.screenshot({
      path: join(evidence, "task-11-provider-default-replacement.png"),
    })
  } finally {
    await running.application.close()
    await rm(userData, { recursive: true, force: true })
  }
})
