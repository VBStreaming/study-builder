import { once } from "node:events"
import { mkdir, writeFile } from "node:fs/promises"
import { createServer } from "node:http"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { _electron as electron, expect } from "@playwright/test"
import type { Page, TestInfo } from "@playwright/test"

const projectRoot = fileURLToPath(new URL("../..", import.meta.url))
const mainPath = join(projectRoot, "dist/electron/main.mjs")
const secret = "assistant-e2e-key"

export async function startFakeProvider(
  responseText: string,
  options: { readonly keepOpen?: boolean } = {},
) {
  const receipts: Array<{ readonly content: string; readonly byteCount: number }> = []
  let cancelledResponses = 0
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
      if (options.keepOpen) {
        response.once("close", () => {
          cancelledResponses += 1
        })
      } else {
        response.end("data: [DONE]\n\n")
      }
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
    cancelledResponses: () => cancelledResponses,
    close: () => {
      server.closeAllConnections()
      return new Promise<void>((resolve) => server.close(() => resolve()))
    },
  }
}

export async function launchAssistant(
  testInfo: TestInfo,
  responseText: string,
  options: { readonly keepOpen?: boolean } = {},
) {
  const workspace = testInfo.outputPath("workspace")
  await mkdir(join(workspace, "src"), { recursive: true })
  await writeFile(join(workspace, "src", "main.ts"), "export const oldValue = true\n")
  await writeFile(join(workspace, ".env"), "TOKEN=must-not-send\n")
  const fake = await startFakeProvider(responseText, options)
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
  await page.getByLabel("유형").selectOption("openai-compatible")
  await page.getByLabel("Base URL").fill(fake.baseUrl)
  await page.getByLabel("모델").fill("fixture-model")
  await page.getByLabel("API 키").fill(secret)
  await page.getByRole("button", { name: "추가", exact: true }).last().click()
  await page.getByRole("button", { name: "제공자 설정 닫기" }).click()
  return { app, page, workspace, fake }
}

export async function prepareAssistantQuestion(
  page: Page,
  question = "현재 테스트 실패 원인과 다음 수정 단계를 설명해 주세요.",
): Promise<void> {
  await page.getByRole("button", { name: "AI 도움 열기" }).click()
  await page.getByLabel("AI 질문").fill(question)
  await page.getByRole("button", { name: "문맥 미리보기" }).click()
  await expect(page.getByRole("button", { name: "확인하고 질문 보내기" })).toBeVisible()
}

export async function relaunchAssistant(testInfo: TestInfo, workspace: string) {
  const app = await electron.launch({
    args: [mainPath, `--user-data-dir=${testInfo.outputPath("user-data")}`],
    cwd: projectRoot,
    env: {
      ...process.env,
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_WORKSPACE: workspace,
    },
  })
  return { app, page: await app.firstWindow() }
}

export async function closeApp(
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

export async function replaceEditorText(
  page: Page,
  text: string,
): Promise<void> {
  const textbox = page.getByRole("textbox", { name: /코드 편집기$/u })
  await textbox.focus()
  await textbox.press("Meta+A")
  await page.keyboard.insertText(text)
}
