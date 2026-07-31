import { mkdir, readdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { expect, test } from "@playwright/test"
import {
  closeApp,
  launchAssistant,
  prepareAssistantQuestion,
  relaunchAssistant,
} from "./assistant-fixture.js"

const projectRoot = fileURLToPath(new URL("../..", import.meta.url))
const evidenceRoot = process.env["EVIDENCE_DIR"]
  ?? join(projectRoot, "..", ".omo", "evidence", "task-12")

async function startStreaming(page: Awaited<ReturnType<typeof launchAssistant>>["page"]) {
  await prepareAssistantQuestion(page)
  await page.getByRole("button", { name: "확인하고 질문 보내기" }).click()
  await expect(page.getByText("응답 중", { exact: true })).toBeVisible()
}

async function filesContaining(root: string, needles: readonly string[]) {
  const matches: string[] = []
  const visit = async (directory: string) => {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) {
        await visit(path)
      } else if (entry.isFile()) {
        const bytes = await readFile(path)
        if (needles.some((needle) => bytes.includes(Buffer.from(needle)))) {
          matches.push(path.slice(root.length + 1))
        }
      }
    }
  }
  await visit(root)
  return matches.sort()
}

async function recordCancellation(name: string, receipts: number, cancellations: number) {
  await mkdir(evidenceRoot, { recursive: true })
  await writeFile(
    join(evidenceRoot, `task-12-cancel-${name}.json`),
    `${JSON.stringify({ receipts, cancellations }, null, 2)}\n`,
  )
}

test("cancels an active response on mode change", async ({}, testInfo) => {
  test.setTimeout(60_000)
  // Given: a provider response that remains open after its first chunk.
  const running = await launchAssistant(testInfo, "mode-stream-marker", { keepOpen: true })
  try {
    await startStreaming(running.page)
    await expect.poll(() => running.fake.receipts.length).toBe(1)

    // When: the user confirms the guarded switch from Practice to Wiki mode.
    running.page.once("dialog", (dialog) => dialog.accept())
    await running.page.getByRole("tablist", { name: "작업공간 모드" })
      .getByRole("tab", { name: "위키" }).click()

    // Then: capability-specific cleanup aborts the provider connection exactly once.
    await expect.poll(() => running.fake.cancelledResponses()).toBe(1)
    await recordCancellation(
      "mode-change",
      running.fake.receipts.length,
      running.fake.cancelledResponses(),
    )
  } finally {
    await closeApp(running.app)
    await running.fake.close()
  }
})

test("cancels an active response when the selected workspace file changes", async ({}, testInfo) => {
  test.setTimeout(60_000)
  // Given: two real workspace files and a response in progress for the first.
  const running = await launchAssistant(testInfo, "file-stream-marker", { keepOpen: true })
  await writeFile(join(running.workspace, "src", "other.ts"), "export const other = true\n")
  try {
    await running.page.getByRole("button", { name: "파일 트리 새로 고침" }).click()
    await expect(
      running.page.getByRole("button", { name: "other.ts", exact: true }),
    ).toBeVisible()
    await expect(
      running.page
        .getByRole("region", { name: "코드 작업공간" })
        .getByRole("button", { name: "main.ts" }),
    ).toBeVisible()
    await startStreaming(running.page)
    await expect.poll(() => running.fake.receipts.length).toBe(1)

    // When: the user selects the other workspace file.
    await running.page.getByRole("button", { name: "other.ts", exact: true }).click()

    // Then: the file-scoped request is aborted exactly once.
    await expect.poll(() => running.fake.cancelledResponses()).toBe(1)
    await recordCancellation(
      "workspace-change",
      running.fake.receipts.length,
      running.fake.cancelledResponses(),
    )
  } finally {
    await closeApp(running.app)
    await running.fake.close()
  }
})

test("cancels an active response when its Electron window is disposed", async ({}, testInfo) => {
  test.setTimeout(60_000)
  // Given: one active request owned by the real renderer window.
  const running = await launchAssistant(testInfo, "window-stream-marker", { keepOpen: true })
  try {
    await startStreaming(running.page)
    await expect.poll(() => running.fake.receipts.length).toBe(1)

    // When: the Electron app disposes the owner window.
    await closeApp(running.app)

    // Then: the main-process request closes instead of surviving as an orphan.
    await expect.poll(() => running.fake.cancelledResponses()).toBe(1)
    await recordCancellation(
      "window-dispose",
      running.fake.receipts.length,
      running.fake.cancelledResponses(),
    )
  } finally {
    await running.fake.close()
  }
})

test("does not persist assistant prompts or responses across restart", async ({}, testInfo) => {
  test.setTimeout(60_000)
  // Given: unique prompt and response markers sent through the real assistant IPC.
  const promptMarker = "TASK12_PROMPT_DO_NOT_PERSIST_9F31"
  const responseMarker = "TASK12_RESPONSE_DO_NOT_PERSIST_6A72"
  const running = await launchAssistant(testInfo, responseMarker)
  const userData = testInfo.outputPath("user-data")
  await mkdir(evidenceRoot, { recursive: true })
  let beforeState: unknown
  try {
    const exchange = await running.page.evaluate(async (question) => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("bridge unavailable")
      const requestId = crypto.randomUUID()
      const terminal = new Promise((resolve) => {
        const stop = api.assistant.onEnd((event) => {
          if (event.requestId !== requestId) return
          stop()
          resolve(event)
        })
      })
      const preview = await api.assistant.preview({
        relativePath: "src/main.ts",
        prompt: JSON.stringify({
          question,
          page: "persistence-page",
          step: "persistence-step",
          terminalSummary: "",
        }),
      })
      if (!preview.ok) return { preview }
      const started = await api.assistant.start({
        previewToken: preview.value.previewToken,
        requestId,
      })
      return { preview, started, terminal: await terminal }
    }, promptMarker)
    expect(exchange).toMatchObject({
      preview: { ok: true },
      started: { ok: true },
      terminal: { outcome: "completed" },
    })
    expect(running.fake.receipts.at(-1)?.content).toContain(promptMarker)
    beforeState = await running.page.evaluate(() => window.studyBuilder?.appState.get())
    expect(JSON.stringify(beforeState)).not.toContain(promptMarker)
    expect(JSON.stringify(beforeState)).not.toContain(responseMarker)
  } finally {
    await closeApp(running.app)
    await running.fake.close()
  }

  // When: persisted user data is scanned and the app restarts from the same directory.
  const diskMatchesBeforeRestart = await filesContaining(
    userData,
    [promptMarker, responseMarker],
  )
  const restarted = await relaunchAssistant(testInfo, running.workspace)
  let afterState: unknown
  try {
    afterState = await restarted.page.evaluate(() => window.studyBuilder?.appState.get())
  } finally {
    await closeApp(restarted.app)
  }
  const diskMatchesAfterRestart = await filesContaining(
    userData,
    [promptMarker, responseMarker],
  )

  // Then: neither marker exists in app state or any user-data file before or after restart.
  expect(diskMatchesBeforeRestart).toEqual([])
  expect(diskMatchesAfterRestart).toEqual([])
  expect(JSON.stringify(afterState)).not.toContain(promptMarker)
  expect(JSON.stringify(afterState)).not.toContain(responseMarker)
  await writeFile(
    join(evidenceRoot, "task-12-assistant-non-persistence.json"),
    `${JSON.stringify({
      promptMarker,
      responseMarker,
      beforeState,
      afterState,
      diskMatchesBeforeRestart,
      diskMatchesAfterRestart,
    }, null, 2)}\n`,
  )
})
