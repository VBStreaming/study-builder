import { once } from "node:events"
import { access, chmod, mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { _electron as electron, expect, test } from "@playwright/test"
import type { TestInfo } from "@playwright/test"
import { markPracticeWorkspace } from "./helpers/practice-template"

const projectRoot = fileURLToPath(new URL("../..", import.meta.url))
const mainPath = join(projectRoot, "dist/electron/main.mjs")
const evidenceRoot = process.env["EVIDENCE_DIR"] ?? join(projectRoot, "../.omo/evidence/task-10")

async function launchTerminal(testInfo: TestInfo, script: string) {
  const workspace = testInfo.outputPath("workspace")
  const receipt = testInfo.outputPath("process-receipt")
  await mkdir(workspace, { recursive: true })
  await writeFile(join(workspace, "gradlew"), script.replaceAll("$RECEIPT", receipt))
  await chmod(join(workspace, "gradlew"), 0o755)
  await markPracticeWorkspace(workspace)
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
  await expect(page.getByTestId("practice-screen")).toHaveAttribute(
    "data-environment-state",
    "ready",
  )
  await expect(
    page.locator(".practice-header").getByText("환경 준비됨"),
  ).toBeVisible()
  await page.locator(".bottom-panel").getByRole("button", {
    name: "테스트 실행",
    exact: true,
  }).click()
  return { app, page, receipt }
}

async function closeApp(app: Awaited<ReturnType<typeof electron.launch>>) {
  const process = app.process()
  await app.evaluate(({ app: electronApp }) => {
    setImmediate(() => electronApp.quit())
  })
  if (process.exitCode === null && process.signalCode === null) {
    await once(process, "exit")
  }
}

function processIsAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ESRCH") {
      return false
    }
    throw error
  }
}

test("runs one approved command and reports real output", async ({}, testInfo) => {
  // Given: a real Electron window and deterministic workspace-root gradlew.
  const { app, page, receipt } = await launchTerminal(
    testInfo,
    "#!/bin/sh\nprintf started > '$RECEIPT'\nsleep 0.2\nprintf 'PTY_FIXTURE_OK\\n'\nexit 0\n",
  )
  try {
    const approval = page.locator(".command-approval")
    await expect(approval).toContainText("./gradlew test")
    await expect(approval).toContainText(
      '["test","--tests","*StudymateApplicationTests"]',
    )
    await expect(access(receipt).then(() => true, () => false)).resolves.toBe(false)
    await page.getByRole("button", { name: "패널 접기" }).click()
    await expect(page.getByRole("button", { name: "패널 펼치기" })).toBeVisible()
    await expect(approval).toBeHidden()
    await page.getByRole("button", { name: "패널 펼치기" }).click()
    await expect(approval).toBeVisible()

    // When: the user explicitly activates the approval button.
    await approval.getByRole("button", { name: "실행", exact: true }).click()

    // Then: xterm shows real PTY output and exit zero becomes the Korean passed state.
    await expect(page.getByLabel("터미널 출력")).toContainText("PTY_FIXTURE_OK")
    await expect(page.getByText("테스트 결과 · 통과")).toBeVisible()
    await expect(access(receipt).then(() => true, () => false)).resolves.toBe(true)
    await page.screenshot({ path: join(evidenceRoot, "task-10-terminal.png") })
    await page.getByRole("button", { name: "패널 닫기" }).click()
    await expect(page.getByText("테스트 결과 · 통과")).toBeHidden()
    await expect(page.getByTestId("practice-screen")).toHaveAttribute("data-run-state", "idle")
  } finally {
    await closeApp(app)
  }
})

test("blocks mismatched approval and cancels active PTY", async ({}, testInfo) => {
  // Given: a long-running fixture that records graceful interrupt cleanup.
  const { app, page, receipt } = await launchTerminal(
    testInfo,
    "#!/bin/sh\nprintf running > '$RECEIPT'\nprintf 'PTY_ACTIVE\\n'\ntrap 'exit 130' INT TERM\nwhile :; do sleep 1; done\n",
  )
  try {
    const denied = await page.evaluate(async () => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge unavailable")
      return api.terminal.approve({
        commandId: "post-controller-test",
        display: "./gradlew test --tests '*PostControllerTest'",
        executable: "./gradlew",
        args: ["test"],
      })
    })
    expect(denied).toMatchObject({ ok: false, error: { code: "PERMISSION_DENIED" } })
    await expect(access(receipt).then(() => true, () => false)).resolves.toBe(false)

    // When: an exact approval starts the PTY and the user cancels it.
    await page.locator(".command-approval").getByRole("button", {
      name: "실행",
      exact: true,
    }).click()
    await expect(page.getByLabel("터미널 출력")).toContainText("PTY_ACTIVE")
    await page.getByRole("button", { name: "중지" }).click()

    // Then: cancellation returns to idle and no active session accepts the old session.
    await expect(page.getByTestId("practice-screen")).toHaveAttribute(
      "data-run-state",
      "idle",
    )
    await expect.poll(async () => access(receipt).then(() => true, () => false)).toBe(true)
    await page.screenshot({ path: join(evidenceRoot, "task-10-terminal-error.png") })
  } finally {
    await closeApp(app)
  }
})

test("graceful quit waits until the active terminal child exits", async ({}, testInfo) => {
  // Given: a real Electron app with a CPU-bound terminal child that records its PID.
  const { app, page, receipt } = await launchTerminal(
    testInfo,
    "#!/bin/sh\nprintf '%s' \"$$\" > '$RECEIPT'\nprintf 'PTY_QUIT_ACTIVE\\n'\nwhile :; do :; done\n",
  )
  let closed = false
  try {
    await page.locator(".command-approval").getByRole("button", {
      name: "실행",
      exact: true,
    }).click()
    await expect(page.getByLabel("터미널 출력")).toContainText("PTY_QUIT_ACTIVE")
    const pid = Number.parseInt(await readFile(receipt, "utf8"), 10)
    expect(processIsAlive(pid)).toBe(true)

    // When: Electron receives a graceful application quit request.
    await closeApp(app)
    closed = true

    // Then: application exit is observed only after its terminal child is gone.
    expect(processIsAlive(pid)).toBe(false)
  } finally {
    if (!closed) await closeApp(app)
  }
})
