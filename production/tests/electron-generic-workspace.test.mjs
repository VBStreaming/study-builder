import assert from "node:assert/strict"
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { test } from "node:test"

import { _electron as electron } from "@playwright/test"

const productionRoot = dirname(dirname(fileURLToPath(import.meta.url)))
const electronExecutable = join(productionRoot, "node_modules/electron/dist/electron")
const stepTimeout = 8_000
const missingDisplaySkip = process.platform === "linux" && !process.env.DISPLAY
  ? "Real Electron requires DISPLAY on Linux; the focused command must be run with DISPLAY=:99 node --test tests/electron-generic-workspace.test.mjs"
  : false

async function step(name, action) {
  console.log(`[step:start] ${name}`)
  let timer
  try {
    const result = await Promise.race([
      action(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Step timed out after ${stepTimeout}ms: ${name}`)), stepTimeout)
      }),
    ])
    console.log(`[step:pass] ${name}`)
    return result
  } finally {
    clearTimeout(timer)
  }
}

async function submitTextDialog(page, expectedMessage, value, action, initialValue = "") {
  console.log(`[dialog:action] ${expectedMessage}`)
  await action()
  console.log(`[dialog:wait] ${expectedMessage}`)
  const dialog = page.getByRole("dialog", { name: expectedMessage })
  const input = dialog.getByRole("textbox", { name: expectedMessage })
  await dialog.waitFor()
  console.log(`[dialog:visible] ${expectedMessage}`)
  assert.equal(await input.inputValue(), initialValue)
  await input.fill(value)
  console.log(`[dialog:filled] ${value}`)
  await input.press("Enter")
  console.log(`[dialog:submitted] ${value}`)
  await dialog.waitFor({ state: "hidden" })
  console.log(`[dialog:closed] ${expectedMessage}`)
}

async function confirmDialog(page, expectedMessage, action) {
  await action()
  const dialog = page.getByRole("dialog", { name: expectedMessage })
  await dialog.waitFor()
  await dialog.getByRole("button", { name: "Confirm", exact: true }).press("Enter")
  await dialog.waitFor({ state: "hidden" })
}

test("drives a generic workspace through the real Electron UI", { timeout: 60_000, skip: missingDisplaySkip }, async () => {
  const temporaryRoot = await mkdtemp(join(tmpdir(), "study-builder-electron-generic-"))
  const workspace = join(temporaryRoot, "arbitrary-python-project")
  const userData = join(temporaryRoot, "user-data")
  const mainPath = join(workspace, "app", "main.py")
  let electronApp

  try {
    await mkdir(dirname(mainPath), { recursive: true })
    await mkdir(userData, { recursive: true })
    await writeFile(join(workspace, "README.md"), "# Arbitrary Python project\n")
    await writeFile(mainPath, "print('seed')\n")
    await writeFile(join(workspace, "config.json"), "{\"mode\":\"test\"}\n")
    await writeFile(join(workspace, ".env"), "GENERIC_SECRET=not-for-renderer\n")
    await writeFile(
      join(userData, "production-workspace.json"),
      `${JSON.stringify({ schemaVersion: 1, path: workspace }, null, 2)}\n`,
    )

    electronApp = await step("launch Electron", () => electron.launch({
      executablePath: electronExecutable,
      args: [`--user-data-dir=${userData}`, productionRoot],
      cwd: productionRoot,
    }))
    const page = await step("open first window", () => electronApp.firstWindow())
    page.setDefaultTimeout(stepTimeout)
    await step("restore workspace", () =>
      page.locator("#workspace-name").getByText("arbitrary-python-project", { exact: true }).waitFor())

    await step("assert restored tree", async () => {
      const tree = page.locator("#tree .entry")
      await tree.filter({ hasText: /^README\.md$/u }).waitFor()
      await tree.filter({ hasText: /^app\/main\.py$/u }).waitFor()
      await tree.filter({ hasText: /^config\.json$/u }).waitFor()
      await tree.filter({ hasText: /^\.env$/u }).waitFor()
    })

    const editor = page.locator("#editor")
    const savedBytes = "print('saved through Electron UI')\n"
    const externalBytes = "print('external change')\n"
    await step("open edit save app/main.py", async () => {
      await page.getByRole("button", { name: "app/main.py", exact: true }).click()
      await page.waitForFunction((expected) => document.querySelector("#editor")?.value === expected, "print('seed')\n")
      assert.equal(await editor.inputValue(), "print('seed')\n")
      await editor.fill(savedBytes)
      await page.getByRole("button", { name: "Save", exact: true }).click()
      await page.locator("#status").getByText("Saved", { exact: true }).waitFor()
      assert.deepEqual(await readFile(mainPath), Buffer.from(savedBytes))
    })

    await step("create notes directory prompt", async () => {
      await submitTextDialog(page, "Relative folder path", "notes", () =>
        page.getByRole("button", { name: "New folder", exact: true }).click())
      await page.getByRole("button", { name: "▸ notes", exact: true }).waitFor()
    })
    await step("create notes/drafts directory prompt", async () => {
      await submitTextDialog(page, "Relative folder path", "notes/drafts", () =>
        page.getByRole("button", { name: "New folder", exact: true }).click())
      await page.getByRole("button", { name: "▸ notes/drafts", exact: true }).waitFor()
    })
    await step("create notes/drafts/todo.txt file prompt", async () => {
      await submitTextDialog(page, "Relative file path", "notes/drafts/todo.txt", () =>
        page.getByRole("button", { name: "New file", exact: true }).click())
      assert.equal((await stat(join(workspace, "notes", "drafts", "todo.txt"))).isFile(), true)
    })

    await step("rename nested file", async () => {
      await submitTextDialog(page, "New relative file path", "notes/drafts/renamed.txt", () =>
        page.getByRole("button", { name: "Rename", exact: true }).click(), "notes/drafts/todo.txt")
      await page.getByRole("button", { name: "notes/drafts/renamed.txt", exact: true }).waitFor()
      assert.equal((await stat(join(workspace, "notes", "drafts", "renamed.txt"))).isFile(), true)
      await assert.rejects(stat(join(workspace, "notes", "drafts", "todo.txt")), { code: "ENOENT" })
    })

    await step("show recoverable dirty conflict", async () => {
      await page.getByRole("button", { name: "app/main.py", exact: true }).click()
      await editor.fill("print('dirty editor')\n")
      await page.locator("#status").getByText("Unsaved changes", { exact: true }).waitFor()
      await writeFile(mainPath, externalBytes)
      await page.locator("#status").getByText("File changed externally; reload before saving", { exact: true }).waitFor()
      assert.equal(await editor.inputValue(), "print('dirty editor')\n")
    })

    await step("reload external bytes from dirty conflict", async () => {
      const reload = page.getByRole("button", { name: "Reload", exact: true })
      await reload.waitFor({ timeout: 2_000 })
      await reload.click()
      await page.waitForFunction((expected) => document.querySelector("#editor")?.value === expected, externalBytes)
      await page.locator("#status").getByText("File reloaded after external change", { exact: true }).waitFor()
      assert.equal(await editor.inputValue(), externalBytes)
      assert.deepEqual(await readFile(mainPath), Buffer.from(externalBytes))
      await editor.fill("print('dirty after reload')\n")
      await page.locator("#status").getByText("Unsaved changes", { exact: true }).waitFor()
      assert.deepEqual(await readFile(mainPath), Buffer.from(externalBytes))
    })

    await step("cancel and confirm discard with keyboard", async () => {
      await page.getByRole("button", { name: "README.md", exact: true }).click()
      const dialog = page.getByRole("dialog", { name: "Discard unsaved changes?" })
      await dialog.waitFor()
      await dialog.press("Escape")
      await dialog.waitFor({ state: "hidden" })
      assert.equal(await editor.inputValue(), "print('dirty after reload')\n")
      await confirmDialog(page, "Discard unsaved changes?", () =>
        page.getByRole("button", { name: "README.md", exact: true }).click())
      assert.equal(await editor.inputValue(), "# Arbitrary Python project\n")
    })

    await step("cancel trash with keyboard", async () => {
      await page.getByRole("button", { name: "notes/drafts/renamed.txt", exact: true }).click()
      await page.getByRole("button", { name: "Trash", exact: true }).click()
      const dialog = page.getByRole("dialog", { name: "Move notes/drafts/renamed.txt to the trash?" })
      await dialog.waitFor()
      await dialog.press("Escape")
      await dialog.waitFor({ state: "hidden" })
      assert.equal((await stat(join(workspace, "notes", "drafts", "renamed.txt"))).isFile(), true)
    })

    await step("run PTY with workspace cwd", async () => {
      await page.getByRole("button", { name: "Start", exact: true }).click()
      const terminalInput = page.getByRole("textbox", { name: "Terminal input" })
      await terminalInput.fill("pwd")
      await terminalInput.press("Enter")
      await page.locator("#terminal-output").getByText(workspace, { exact: false }).waitFor()
      await page.getByRole("button", { name: "Stop", exact: true }).click()
    })

    await step("close Electron", () => electronApp.close())
    electronApp = undefined
  } finally {
    if (electronApp !== undefined) await electronApp.close().catch(() => undefined)
    await rm(temporaryRoot, { recursive: true, force: true })
  }
})
