import { spawn } from "node:child_process"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { _electron as electron, expect, test } from "@playwright/test"

const projectRoot = fileURLToPath(new URL("../..", import.meta.url))
const mainPath = join(projectRoot, "dist/electron/main.mjs")
const electronCli = join(projectRoot, "node_modules/electron/cli.js")

test("loads the Study Builder shell with isolation", async ({}, testInfo) => {
  // Given: the built desktop application.
  const app = await electron.launch({
    args: [mainPath, `--user-data-dir=${testInfo.outputPath("user-data")}`],
    cwd: projectRoot,
  })

  try {
    // When: the real BrowserWindow finishes loading.
    const page = await app.firstWindow()
    await expect(
      page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible()
    await expect(page.locator(".library-item")).toHaveCount(2)
    await expect(page.getByText("승민님")).toHaveCount(0)
    await expect(
      page.getByRole("progressbar", {
        name: "SpringBoot를 이용한 백엔드 서비스 만들기 진행률",
      }).first(),
    ).toHaveAttribute("aria-valuenow", "0")
    const surface = await page.evaluate(() => {
      const api: unknown = Object.getOwnPropertyDescriptor(
        window,
        "studyBuilder",
      )?.value
      const leaves = typeof api !== "object" || api === null
        ? []
        : Object.entries(api).flatMap(([group, methods]) =>
            typeof methods === "object" && methods !== null
              ? Object.keys(methods).map((method) => `${group}.${method}`)
              : [],
          )
      const globalNames = Object.getOwnPropertyNames(window)
      return {
        process: globalNames.includes("process") ? "defined" : "undefined",
        require: globalNames.includes("require") ? "defined" : "undefined",
        electron: globalNames.includes("electron") ? "defined" : "undefined",
        leaves: leaves.sort(),
        assets: [...document.querySelectorAll("script[src], link[href]")].map(
          (element) =>
            element instanceof HTMLScriptElement ? element.src : element.getAttribute("href") ?? "",
        ),
      }
    })

    // Then: Node/Electron globals are absent and only explicit capabilities exist.
    expect(surface).toEqual({
      process: "undefined",
      require: "undefined",
      electron: "undefined",
      assets: expect.arrayContaining([
        expect.stringMatching(/^file:.*\/dist\/client\/assets\//),
      ]),
      leaves: [
        "appState.get", "appState.update",
        "assistant.cancel", "assistant.onChunk", "assistant.onEnd", "assistant.preview", "assistant.previewWiki", "assistant.start",
        "environment.inspect",
        "file.create", "file.read", "file.write",
        "navigation.openExternal",
        "provider.authStatus", "provider.cancelTest", "provider.clearKey", "provider.list", "provider.listModels", "provider.login", "provider.remove", "provider.replaceKey", "provider.save", "provider.setDefault", "provider.test",
        "terminal.approve", "terminal.cancel", "terminal.input", "terminal.onData", "terminal.onExit", "terminal.resize", "terminal.start",
        "wiki.create", "wiki.get", "wiki.list", "wiki.remove", "wiki.savePracticeNote", "wiki.update",
        "workspace.createDirectory", "workspace.initializeTemplate", "workspace.onDidChange", "workspace.pick", "workspace.rename", "workspace.restore", "workspace.trash", "workspace.tree", "workspace.unwatch", "workspace.watch",
      ].sort(),
    })
    await page.screenshot({
      path: join(projectRoot, ".omo/evidence/task-5/task-5-shell.png"),
    })
  } finally {
    await app.close()
  }
})

test("keeps the bridge out of subframes and blocks navigation", async ({}, testInfo) => {
  // Given: the real packaged renderer and its only BrowserWindow.
  const app = await electron.launch({
    args: [mainPath, `--user-data-dir=${testInfo.outputPath("user-data")}`],
    cwd: projectRoot,
  })

  try {
    const page = await app.firstWindow()
    await expect(
      page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible()
    const originalUrl = page.url()

    // When: popup, top-level navigation, and a subframe capability access are attempted.
    const result = await page.evaluate(() => {
      const popup = window.open("https://example.com/")
      const frame = document.createElement("iframe")
      frame.src = "data:text/html,<title>untrusted</title>"
      document.body.append(frame)
      const subframeApi =
        frame.contentWindow === null || !("studyBuilder" in frame.contentWindow)
          ? "undefined"
          : "defined"
      frame.remove()
      window.location.href = "https://example.com/"
      return { popupWasNull: popup === null, subframeApi }
    })

    // Then: no new window or capability appears and navigation remains local.
    await expect.poll(() => app.windows().length).toBe(1)
    await expect.poll(() => page.url()).toBe(originalUrl)
    await expect.poll(() =>
      page.evaluate(() =>
        document.body.innerText.includes("오늘 이어서 배울까요?"),
      ),
    ).toBe(true)
    expect(result).toEqual({ popupWasNull: true, subframeApi: "undefined" })
    await page.screenshot({
      path: join(projectRoot, ".omo/evidence/task-5/task-5-shell-security.png"),
    })
  } finally {
    await app.close()
  }
})

test("fails closed for an invalid renderer URL", async ({}, testInfo) => {
  // Given: the real Electron binary with an untrusted renderer environment.
  const environment = { ...process.env }
  delete environment["ELECTRON_RUN_AS_NODE"]
  const child = spawn(process.execPath, [
    electronCli,
    mainPath,
    `--user-data-dir=${testInfo.outputPath("invalid-renderer-user-data")}`,
  ], {
    cwd: projectRoot,
    env: {
      ...environment,
      ELECTRON_RENDERER_URL: "https://example.com/",
    },
    stdio: ["ignore", "pipe", "pipe"],
  })
  const stderr: Buffer[] = []
  child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk))
  const killTimer = setTimeout(() => child.kill("SIGKILL"), 10_000)

  // When: startup resolves the renderer target.
  const outcome = await new Promise<{
    readonly code: number | null
    readonly signal: NodeJS.Signals | null
  }>((resolve, reject) => {
    child.once("error", reject)
    child.once("close", (code, signal) => {
      clearTimeout(killTimer)
      resolve({ code, signal })
    })
  })

  // Then: bootstrap exits nonzero without an unhandled rejection or forced kill.
  expect(outcome).toEqual({ code: 1, signal: null })
  expect(Buffer.concat(stderr).toString("utf8")).not.toContain(
    "UnhandledPromiseRejection",
  )
})
