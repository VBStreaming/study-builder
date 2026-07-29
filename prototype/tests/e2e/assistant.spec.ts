import { once } from "node:events"
import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { _electron as electron, expect, test } from "@playwright/test"
import type { Page, TestInfo } from "@playwright/test"

const projectRoot = fileURLToPath(new URL("../..", import.meta.url))
const mainPath = join(projectRoot, "dist/electron/main.mjs")
const evidenceRoot = process.env["EVIDENCE_DIR"]
  ?? join(projectRoot, "..", ".omo", "evidence", "task-12")
const secret = "assistant-e2e-key"

function hash(value: Buffer | string): string {
  return createHash("sha256").update(value).digest("hex")
}

async function startFakeProvider(responseText: string) {
  const receipts: Array<{ readonly content: string; readonly byteCount: number }> = []
  const server = createServer((request, response) => {
    let body = ""
    request.setEncoding("utf8")
    request.on("data", (chunk: string) => {
      body += chunk
    })
    request.on("end", () => {
      const parsed = JSON.parse(body) as {
        readonly messages: readonly { readonly content: string }[]
      }
      const content = parsed.messages.at(-1)?.content ?? ""
      receipts.push({ content, byteCount: Buffer.byteLength(content, "utf8") })
      const snapshot = JSON.parse(content) as {
        readonly selectedFile?: { readonly revision?: number }
      }
      const renderedResponse = responseText.replace(
        '"baseRevision":0',
        `"baseRevision":${snapshot.selectedFile?.revision ?? 0}`,
      )
      response.writeHead(200, { "content-type": "text/event-stream" })
      response.write(`data: ${JSON.stringify({
        choices: [{ delta: { content: renderedResponse } }],
      })}\n\n`)
      response.end("data: [DONE]\n\n")
    })
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const address = server.address()
  if (address === null || typeof address === "string") {
    throw new Error("fake provider address unavailable")
  }
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    receipts,
    close: () => {
      server.closeAllConnections()
      return new Promise<void>((resolve) => server.close(() => resolve()))
    },
  }
}

async function launchAssistant(
  testInfo: TestInfo,
  responseText: string,
) {
  const workspace = testInfo.outputPath("workspace")
  await mkdir(join(workspace, "src"), { recursive: true })
  await writeFile(join(workspace, "src", "main.ts"), "export const oldValue = true\n")
  await writeFile(join(workspace, ".env"), "TOKEN=must-not-send\n")
  const fake = await startFakeProvider(responseText)
  const app = await electron.launch({
    args: [mainPath, `--user-data-dir=${testInfo.outputPath("user-data")}`],
    cwd: projectRoot,
    env: {
      ...process.env,
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_WORKSPACE: workspace,
    },
  })
  const page = await app.firstWindow()
  await page.getByRole("button", { name: "학습 모드 열기" }).click()
  await page.getByRole("button", { name: "작업공간 폴더 선택" }).click()
  await page.getByRole("button", { name: "AI 제공자 설정" }).click()
  await page.getByLabel("제공자 이름").fill("Assistant fixture")
  await page.getByLabel("Base URL").fill(fake.baseUrl)
  await page.getByLabel("모델").fill("fixture-model")
  await page.getByLabel("API 키").fill(secret)
  await page.getByRole("button", { name: "추가", exact: true }).last().click()
  await page.getByRole("button", { name: "기본값으로 설정" }).click()
  await page.getByRole("button", { name: "제공자 설정 닫기" }).click()
  return { app, page, workspace, fake }
}

async function closeApp(
  app: Awaited<ReturnType<typeof electron.launch>>,
): Promise<void> {
  const child = app.process()
  await app.evaluate(({ app: electronApp }) => {
    setImmediate(() => electronApp.quit())
  }).catch(() => undefined)
  if (child.exitCode === null && child.signalCode === null) {
    await Promise.race([
      once(child, "exit"),
      new Promise((resolve) => setTimeout(resolve, 2_000)),
    ])
  }
  expect(child.exitCode !== null || child.signalCode !== null).toBe(true)
}

async function replaceEditorText(page: Page, text: string): Promise<void> {
  const textbox = page.getByRole("textbox", { name: /코드 편집기$/u })
  await textbox.focus()
  await textbox.press("Meta+A")
  await page.keyboard.insertText(text)
}

test("applies an approved proposal to the dirty editor buffer before separate save", async ({}, testInfo) => {
  test.setTimeout(60_000)
  // Given: a real selected file and local provider returning a revision-scoped proposal.
  const replacement = "export const proposedValue = true\n"
  const proposal = JSON.stringify({
    relativePath: "src/main.ts",
    baseRevision: 0,
    replacement,
  })
  const running = await launchAssistant(
    testInfo,
    `경로 불일치를 수정하세요.\n<study-builder-proposal>${proposal}</study-builder-proposal>`,
  )
  await mkdir(evidenceRoot, { recursive: true })
  try {
    const before = await readFile(join(running.workspace, "src", "main.ts"))
    const agentButton = running.page.getByRole("button", { name: "현재 오류 도움 열기" })

    // When: context is previewed, explicitly confirmed, reviewed, and applied.
    await agentButton.click()
    const previewBytes = Number(
      (await running.page.getByText(/\/ 131,072 bytes$/u).textContent())
        ?.split(" ")[0]?.replaceAll(",", ""),
    )
    await running.page.getByRole("button", { name: /이 문맥으로 질문하기/u }).click()
    await expect(running.page.getByRole("button", { name: /수정안 검토/u })).toBeVisible()
    await running.page.getByRole("button", { name: /수정안 검토/u }).click()
    await running.page.getByRole("button", { name: "적용", exact: true }).click()

    // Then: Apply changes only Monaco and M; a separate Save changes disk.
    const afterApply = await readFile(join(running.workspace, "src", "main.ts"))
    expect(hash(afterApply)).toBe(hash(before))
    await expect(
      running.page.getByLabel("코드 작업공간").getByLabel("수정됨"),
    ).toBeVisible()
    await expect(running.page.locator(".view-lines")).toContainText("proposedValue")
    expect(running.fake.receipts.at(-1)?.byteCount).toBe(previewBytes)
    await running.page.screenshot({
      path: join(evidenceRoot, "task-12-assistant-buffer-apply.png"),
    })
    await running.page.getByRole("button", { name: "저장", exact: true }).click()
    await expect.poll(() => readFile(join(running.workspace, "src", "main.ts"), "utf8"))
      .toBe(replacement)
    await writeFile(
      join(evidenceRoot, "task-12-context-receipt.json"),
      `${JSON.stringify({
        previewBytes,
        sentBytes: running.fake.receipts.at(-1)?.byteCount,
        diskBeforeApply: hash(before),
        diskAfterApply: hash(afterApply),
        diskAfterSave: hash(replacement),
      }, null, 2)}\n`,
    )
  } finally {
    await closeApp(running.app)
    await running.fake.close()
  }
})

test("rejects unsafe proposals and preserves dirty buffer on save conflict", async ({}, testInfo) => {
  test.setTimeout(60_000)
  // Given: effect-looking text and a proposal targeting a different file.
  const unsafe = [
    "/Users/example/secret",
    "rm -rf ./workspace",
    "sb:terminal:start",
    `<study-builder-proposal>${JSON.stringify({
      relativePath: ".env",
      baseRevision: 0,
      replacement: "TOKEN=leak",
    })}</study-builder-proposal>`,
  ].join("\n")
  const running = await launchAssistant(testInfo, unsafe)
  await mkdir(evidenceRoot, { recursive: true })
  try {
    // When: the response completes and the selected file becomes stale before Save.
    const opener = running.page.getByRole("button", { name: "현재 오류 도움 열기" })
    await opener.focus()
    await opener.click()
    await expect(running.page.getByRole("button", { name: /이 문맥으로 질문하기/u })).toBeVisible()
    await running.page.keyboard.press("Escape")
    await expect(opener).toBeFocused()
    await opener.click()
    await running.page.getByRole("button", { name: /이 문맥으로 질문하기/u }).click()
    await expect(running.page.getByLabel("AI 응답")).toContainText("sb:terminal:start")
    await expect(running.page.getByRole("button", { name: /수정안 검토/u })).toHaveCount(0)
    expect(running.fake.receipts.at(-1)?.content).not.toContain("must-not-send")

    await replaceEditorText(running.page, "export const dirtyBuffer = true\n")
    const external = await running.page.evaluate(async () => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("bridge unavailable")
      const loaded = await api.file.read({ relativePath: "src/main.ts" })
      if (!loaded.ok) return loaded
      return api.file.write({
        relativePath: "src/main.ts",
        content: "export const externalValue = true\n",
        expectedRevision: loaded.value.revision,
        confirmed: true,
      })
    })
    expect(external).toMatchObject({ ok: true })
    await running.page.keyboard.press("Meta+S")

    // Then: model text is inert, disk keeps the external value, and dirty Monaco survives.
    await expect(running.page.getByRole("alert").filter({ hasText: "외부 변경과 충돌" }))
      .toBeVisible()
    await expect(running.page.locator(".view-lines")).toContainText("dirtyBuffer")
    expect(await readFile(join(running.workspace, "src", "main.ts"), "utf8"))
      .toBe("export const externalValue = true\n")
    await expect(running.page.locator(".terminal-running")).toHaveCount(0)
    await running.page.screenshot({
      path: join(evidenceRoot, "task-12-assistant-error.png"),
    })
    running.page.once("dialog", (dialog) => void dialog.accept())
    await running.page.getByRole("button", { name: "다시 불러오기" }).click()
    await expect(running.page.getByRole("button", { name: "저장", exact: true }))
      .toBeDisabled()
  } finally {
    await closeApp(running.app)
    await running.fake.close()
  }
})
