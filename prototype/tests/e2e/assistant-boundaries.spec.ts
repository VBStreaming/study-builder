import { createHash } from "node:crypto"
import { mkdir, readFile, symlink, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { expect, test } from "@playwright/test"
import { closeApp, launchAssistant } from "./assistant-fixture.js"

const projectRoot = fileURLToPath(new URL("../..", import.meta.url))
const evidenceRoot = process.env["EVIDENCE_DIR"]
  ?? join(projectRoot, "..", ".omo", "evidence", "task-12")

function hash(value: Buffer | string): string {
  return createHash("sha256").update(value).digest("hex")
}

test("rejects every excluded file through real assistant preview IPC", async ({}, testInfo) => {
  test.setTimeout(60_000)
  // Given: secret, ignored, unsafe-byte, over-limit, missing, and outside files.
  const running = await launchAssistant(testInfo, "provider must not receive a request")
  const outside = testInfo.outputPath("outside.ts")
  await mkdir(join(running.workspace, "node_modules"), { recursive: true })
  await writeFile(join(running.workspace, "credentials.json"), "{}")
  await writeFile(join(running.workspace, "node_modules", "ignored.ts"), "ignored")
  await writeFile(join(running.workspace, "binary.ts"), Buffer.from([0, 1, 2]))
  await writeFile(join(running.workspace, "invalid.ts"), Buffer.from([0xc3, 0x28]))
  await writeFile(join(running.workspace, "oversized.ts"), Buffer.alloc(2 * 1_024 * 1_024 + 1, 65))
  await writeFile(outside, "outside")
  await symlink(outside, join(running.workspace, "outside-link.ts"))
  await mkdir(evidenceRoot, { recursive: true })
  try {
    const paths = [
      ".env",
      "credentials.json",
      "node_modules/ignored.ts",
      "outside-link.ts",
      "missing.ts",
      "binary.ts",
      "invalid.ts",
      "oversized.ts",
      outside,
    ]

    // When: each path is selected for a context preview through the exposed bridge.
    const results = await running.page.evaluate(async (relativePaths) => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("bridge unavailable")
      const prompt = JSON.stringify({
        question: "boundary check",
        page: "page",
        step: "step",
        terminalSummary: "",
      })
      return Promise.all(relativePaths.map(async (relativePath) => ({
        relativePath,
        result: await api.assistant.preview({ relativePath, prompt }),
      })))
    }, paths)

    // Then: every preview is denied and no bytes reach the provider.
    expect(results).toHaveLength(paths.length)
    expect(results.every(({ result }) => !result.ok)).toBe(true)
    expect(running.fake.receipts).toEqual([])
    await writeFile(
      join(evidenceRoot, "task-12-real-ipc-exclusions.json"),
      `${JSON.stringify({ results, providerReceipts: running.fake.receipts }, null, 2)}\n`,
    )
  } finally {
    await closeApp(running.app)
    await running.fake.close()
  }
})

test("cancels Diff Review without changing Monaco, dirty state, or disk", async ({}, testInfo) => {
  test.setTimeout(60_000)
  // Given: a valid revision-scoped proposal in the real Diff Review.
  const replacement = "export const cancelledProposal = true\n"
  const proposal = JSON.stringify({
    relativePath: "src/main.ts",
    baseRevision: 0,
    replacement,
  })
  const running = await launchAssistant(
    testInfo,
    `<study-builder-proposal>${proposal}</study-builder-proposal>`,
  )
  await mkdir(evidenceRoot, { recursive: true })
  try {
    const beforeDisk = await readFile(join(running.workspace, "src", "main.ts"))
    const beforeEditor = await running.page.getByRole("textbox", { name: /코드 편집기$/u })
      .textContent()
    const opener = running.page.getByRole("button", { name: "현재 오류 도움 열기" })
    await opener.click()
    await running.page.getByRole("button", { name: /이 문맥으로 질문하기/u }).click()
    await running.page.getByRole("button", { name: /수정안 검토/u }).click()

    // When: the user chooses Cancel instead of Apply.
    await running.page.getByLabel("Diff Review")
      .getByRole("button", { name: "취소", exact: true }).click()

    // Then: review closes and editor, dirty marker, and disk are byte-for-byte unchanged.
    await expect(running.page.getByLabel("Diff Review")).toHaveCount(0)
    const afterEditor = await running.page.getByRole("textbox", { name: /코드 편집기$/u })
      .textContent()
    const afterDisk = await readFile(join(running.workspace, "src", "main.ts"))
    expect(afterEditor).toBe(beforeEditor)
    expect(hash(afterDisk)).toBe(hash(beforeDisk))
    await expect(running.page.getByLabel("코드 작업공간").getByLabel("수정됨"))
      .toHaveCount(0)
    await running.page.screenshot({
      path: join(evidenceRoot, "task-12-diff-cancel.png"),
    })
    await writeFile(
      join(evidenceRoot, "task-12-diff-cancel.json"),
      `${JSON.stringify({
        editorUnchanged: afterEditor === beforeEditor,
        dirtyCount: 0,
        diskBefore: hash(beforeDisk),
        diskAfter: hash(afterDisk),
      }, null, 2)}\n`,
    )
  } finally {
    await closeApp(running.app)
    await running.fake.close()
  }
})
