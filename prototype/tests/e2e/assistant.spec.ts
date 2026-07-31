import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { expect, test } from "@playwright/test"
import {
  closeApp,
  launchAssistant,
  prepareAssistantQuestion,
  replaceEditorText,
} from "./assistant-fixture.js"

const projectRoot = fileURLToPath(new URL("../..", import.meta.url))
const evidenceRoot = process.env["EVIDENCE_DIR"]
  ?? join(projectRoot, "..", ".omo", "evidence", "task-12")

function hash(value: Buffer | string): string {
  return createHash("sha256").update(value).digest("hex")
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
    const selected = await running.page.evaluate(async () => {
      const result = await window.studyBuilder?.file.read({
        relativePath: "src/main.ts",
      })
      return result?.ok ? result.value : null
    })
    expect(selected).not.toBeNull()
    if (selected === null) return
    const expectedSnapshot = {
      question: "현재 테스트 실패 원인과 다음 수정 단계를 설명해 주세요.",
      page: "Chapter 00",
      step: "프로젝트 생성과 패키지 구조",
      conversation: [],
      selectedFile: {
        relativePath: selected.relativePath,
        revision: selected.revision,
        content: selected.content,
      },
      relatedFiles: [],
      terminalSummary: "",
    }
    // When: context is previewed, explicitly confirmed, reviewed, and applied.
    await prepareAssistantQuestion(running.page)
    await expect(running.page.locator(".agent-context")).toContainText(
      expectedSnapshot.page,
    )
    await expect(running.page.locator(".agent-context")).toContainText(
      expectedSnapshot.step,
    )
    await expect(running.page.locator(".agent-context")).toContainText(
      expectedSnapshot.selectedFile.relativePath,
    )
    const previewBytes = Number(
      (await running.page.getByText(/\/ 131,072 bytes$/u).textContent())
        ?.split(" ")[0]?.replaceAll(",", ""),
    )
    await running.page.getByRole("button", { name: "확인하고 질문 보내기" }).click()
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
    const receipt = running.fake.receipts.at(-1)
    const sentSnapshot = JSON.parse(receipt?.content ?? "{}")
    const { instructions: _instructions, ...sentPayload } = sentSnapshot
    expect(sentSnapshot).toMatchObject(expectedSnapshot)
    expect(sentSnapshot.instructions).toEqual(expect.arrayContaining([
      expect.stringContaining("Java와 Spring Boot"),
    ]))
    expect(Object.keys(sentSnapshot)).toEqual([
      "instructions",
      "question",
      "page",
      "step",
      "conversation",
      "selectedFile",
      "relatedFiles",
      "terminalSummary",
    ])
    expect(receipt?.byteCount).toBe(previewBytes)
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
        sentBytes: receipt?.byteCount,
        payloadMatchesExpected: JSON.stringify(sentPayload) === JSON.stringify(expectedSnapshot),
        fieldOrder: Object.keys(sentSnapshot),
        expectedSnapshot,
        sentSnapshot,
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
    "touch assistant-executed-marker",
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
    const opener = running.page.getByRole("button", { name: "AI 도움 열기" })
    await opener.focus()
    await prepareAssistantQuestion(running.page)
    await running.page.keyboard.press("Escape")
    await expect(opener).toBeFocused()
    await prepareAssistantQuestion(running.page)
    await running.page.getByRole("button", { name: "확인하고 질문 보내기" }).click()
    await expect(
      running.page.getByLabel("AI 대화").locator(".agent-message.assistant"),
    ).toContainText("sb:terminal:start")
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
    await expect(readFile(join(running.workspace, "assistant-executed-marker")))
      .rejects.toMatchObject({ code: "ENOENT" })
    await expect(running.page.locator(".terminal-running")).toHaveCount(0)
    await running.page.screenshot({
      path: join(evidenceRoot, "task-12-assistant-error.png"),
    })
    await writeFile(
      join(evidenceRoot, "task-12-inert-assistant-output.json"),
      `${JSON.stringify({
        unsafeOutput: unsafe,
        proposalReviewCount: 0,
        terminalRunningCount: 0,
        processMarkerExists: false,
        diskContent: await readFile(join(running.workspace, "src", "main.ts"), "utf8"),
      }, null, 2)}\n`,
    )
    running.page.once("dialog", (dialog) => void dialog.accept())
    await running.page.getByRole("button", { name: "다시 불러오기" }).click()
    await expect(running.page.getByRole("button", { name: "저장", exact: true }))
      .toBeDisabled()
  } finally {
    await closeApp(running.app)
    await running.fake.close()
  }
})
