import { createServer } from "node:http"
import {
  access,
  mkdir,
  readFile,
  readdir,
  rm,
  stat,
  symlink,
  writeFile,
} from "node:fs/promises"
import { join } from "node:path"
import { expect, test } from "@playwright/test"
import type { ServerResponse } from "node:http"
import type {} from "../../src/electron-api.d.ts"
import {
  createElectronSandbox,
  launchElectron,
  type ElectronFixture,
} from "./helpers/electron-app"

async function closeCleanly(
  fixture: ElectronFixture,
  removeRoot = true,
): Promise<void> {
  const cleanup = await fixture.close({ removeRoot })
  expect(cleanup).toEqual({
    processExited: true,
    rootRemoved: removeRoot ? true : null,
    leakedProcessIds: [],
  })
  expect(fixture.errors).toEqual([])
}

async function allFileContents(root: string): Promise<Buffer[]> {
  const contents: Buffer[] = []
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name)
    if (entry.isDirectory()) contents.push(...await allFileContents(path))
    else if (entry.isFile()) contents.push(await readFile(path))
  }
  return contents
}

async function startRecoverableProvider() {
  let mode: "server-error" | "hang" = "server-error"
  const hangingResponses = new Set<ServerResponse>()
  const server = createServer((request, response) => {
    request.resume()
    if (mode === "server-error") {
      response.writeHead(503, { "content-type": "application/json" })
      response.end('{"error":"fixture"}')
      return
    }
    hangingResponses.add(response)
    request.once("close", () => hangingResponses.delete(response))
  })
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const address = server.address()
  if (address === null || typeof address === "string") {
    throw new Error("Provider fixture address unavailable")
  }
  return {
    baseUrl: `http://127.0.0.1:${address.port}`,
    hang: () => {
      mode = "hang"
    },
    close: async () => {
      for (const response of hangingResponses) response.destroy()
      server.closeAllConnections()
      await new Promise<void>((resolve) => server.close(() => resolve()))
    },
  }
}

test("isolates a fresh launch and restores the same state after restart", async ({}, testInfo) => {
  test.setTimeout(30_000)
  const sandbox = await createElectronSandbox(testInfo)
  let fixture = await launchElectron(testInfo, { sandbox })

  try {
    await expect(
      fixture.page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible()
    const persisted = await fixture.page.evaluate(async () => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge missing")
      const current = await api.appState.get()
      if (!current.ok) return current
      return api.appState.update({
        expectedRevision: current.value.revision,
        patch: { screen: "practice", mode: "practice", step: 2 },
      })
    })
    expect(persisted).toMatchObject({
      ok: true,
      value: { state: { screen: "practice", mode: "practice", step: 2 } },
    })
  } finally {
    await closeCleanly(fixture, false)
  }

  fixture = await launchElectron(testInfo, { sandbox })
  try {
    await expect(fixture.page.getByTestId("practice-screen")).toBeVisible()
    const restored = await fixture.page.evaluate(async () => {
      const result = await window.studyBuilder?.appState.get()
      return result?.ok ? result.value.state : null
    })
    expect(restored).toMatchObject({
      screen: "practice",
      mode: "practice",
      step: 2,
    })
  } finally {
    await closeCleanly(fixture)
  }
})

test("preserves corrupt local bytes and recovers with a valid seed", async ({}, testInfo) => {
  test.setTimeout(30_000)
  const sandbox = await createElectronSandbox(testInfo)
  const dataDirectory = join(sandbox.userData, "study-builder")
  const dataPath = join(dataDirectory, "app-data.json")
  const corruptBytes = Buffer.from('{"schemaVersion":1,"books":[BROKEN]\n')
  await mkdir(dataDirectory, { recursive: true })
  await writeFile(dataPath, corruptBytes)
  const fixture = await launchElectron(testInfo, { sandbox })

  try {
    await expect(
      fixture.page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible()
    const entries = await readdir(dataDirectory)
    const preserved = entries.filter((entry) =>
      entry.startsWith("app-data.json.corrupt-"),
    )
    expect(preserved).toHaveLength(1)
    expect(await readFile(join(dataDirectory, preserved[0] ?? ""))).toEqual(
      corruptBytes,
    )
    const recovered = JSON.parse(await readFile(dataPath, "utf8")) as {
      readonly schemaVersion?: unknown
      readonly books?: unknown
    }
    expect(recovered.schemaVersion).toBe(1)
    expect(Array.isArray(recovered.books)).toBe(true)
  } finally {
    await closeCleanly(fixture)
  }
})

test("normalizes picker edges and blocks outside or conflicting file writes", async ({}, testInfo) => {
  test.setTimeout(45_000)
  const sandbox = await createElectronSandbox(testInfo)
  const outsidePath = join(sandbox.root, "outside.txt")
  const filePath = join(sandbox.workspace, "main.ts")
  await writeFile(outsidePath, "outside-secret\n")
  await writeFile(filePath, "export const value = 1\n")
  await symlink(outsidePath, join(sandbox.workspace, "outside-link.txt"))

  let fixture = await launchElectron(testInfo, {
    sandbox,
    environment: { STUDY_BUILDER_TEST_PICKER_RESULT: "cancelled" },
  })
  try {
    await expect(
      fixture.page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible()
    const cancelled = await fixture.page.evaluate(async () => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge missing")
      return api.workspace.pick()
    })
    expect(cancelled).toEqual({ ok: true, value: null })
  } finally {
    await closeCleanly(fixture, false)
  }

  fixture = await launchElectron(testInfo, {
    sandbox,
    environment: { STUDY_BUILDER_TEST_PICKER_RESULT: "denied" },
  })
  try {
    await expect(
      fixture.page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible()
    const denied = await fixture.page.evaluate(async () => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge missing")
      return api.workspace.pick()
    })
    expect(denied).toMatchObject({
      ok: false,
      error: { code: "IO_ERROR", retryable: true },
    })
  } finally {
    await closeCleanly(fixture, false)
  }

  fixture = await launchElectron(testInfo, { sandbox })
  try {
    await expect(
      fixture.page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible()
    const boundary = await fixture.page.evaluate(async () => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge missing")
      const selected = await api.workspace.pick()
      const traversal = await api.file.read({ relativePath: "../outside.txt" })
      const symlinked = await api.file.read({ relativePath: "outside-link.txt" })
      const current = await api.file.read({ relativePath: "main.ts" })
      return { selected, traversal, symlinked, current }
    })
    expect(boundary.selected).toMatchObject({ ok: true, value: { name: "workspace" } })
    expect(boundary.traversal).toMatchObject({
      ok: false,
      error: { code: "PERMISSION_DENIED" },
    })
    expect(boundary.symlinked).toMatchObject({
      ok: false,
      error: { code: "PERMISSION_DENIED" },
    })
    if (!boundary.current.ok) throw new Error("Fixture file was not readable")

    await writeFile(filePath, "export const value = 222\n")
    const conflict = await fixture.page.evaluate(async ({ revision }) => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge missing")
      return api.file.write({
        relativePath: "main.ts",
        content: "export const value = 3\n",
        expectedRevision: revision,
        confirmed: true,
      })
    }, { revision: boundary.current.value.revision })
    expect(conflict).toMatchObject({
      ok: false,
      error: { code: "CONFLICT", retryable: true },
    })
    expect(await readFile(filePath, "utf8")).toBe("export const value = 222\n")
    expect(await readFile(outsidePath, "utf8")).toBe("outside-secret\n")
  } finally {
    await closeCleanly(fixture)
  }
})

test("recovers provider failure and cancellation without persisting a key", async ({}, testInfo) => {
  test.setTimeout(45_000)
  const provider = await startRecoverableProvider()
  const fixture = await launchElectron(testInfo, {
    environment: { STUDY_BUILDER_TEST_DISABLE_ENCRYPTION: "1" },
  })
  const apiKey = "task-14-session-key"

  try {
    await expect(
      fixture.page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible()
    const saved = await fixture.page.evaluate(async ({ baseUrl, apiKey }) => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge missing")
      return api.provider.save({
        name: "Recovery fixture",
        type: "openai-compatible",
        baseUrl,
        model: "fixture-model",
        reasoningEffort: "default",
        apiKey,
        persistKey: false,
        sessionOnlyConfirmed: true,
      })
    }, { baseUrl: provider.baseUrl, apiKey })
    if (!saved.ok) throw new Error(`Provider save failed: ${saved.error.code}`)

    const failed = await fixture.page.evaluate(async ({ providerId }) => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge missing")
      return api.provider.test({
        providerId,
        requestId: "provider-server-error",
      })
    }, { providerId: saved.value.id })
    expect(failed).toMatchObject({
      ok: false,
      error: { code: "PROVIDER_ERROR", retryable: true },
    })

    provider.hang()
    const cancelled = await fixture.page.evaluate(async ({ providerId }) => {
      const api = window.studyBuilder
      if (api === undefined) throw new Error("Study Builder bridge missing")
      const pending = api.provider.test({
        providerId,
        requestId: "provider-cancelled",
      })
      await new Promise<void>((resolve) => setTimeout(resolve, 100))
      const cancellation = await api.provider.cancelTest({
        requestId: "provider-cancelled",
      })
      return { cancellation, result: await pending }
    }, { providerId: saved.value.id })
    expect(cancelled).toMatchObject({
      cancellation: {
        ok: true,
        value: { requestId: "provider-cancelled", cancelled: true },
      },
      result: { ok: false, error: { code: "CANCELLED" } },
    })

    const persisted = await allFileContents(fixture.userData)
    expect(persisted.some((content) => content.includes(apiKey))).toBe(false)
  } finally {
    try {
      await closeCleanly(fixture)
    } finally {
      await provider.close()
    }
  }
})

test("keeps Node and test injections outside the renderer and denies popups", async ({}, testInfo) => {
  test.setTimeout(30_000)
  const first = await launchElectron(testInfo)
  const secondSandbox = await createElectronSandbox(testInfo)

  try {
    await expect(
      first.page.getByRole("heading", { name: "오늘 이어서 배울까요?" }),
    ).toBeVisible()
    const surface = await first.page.evaluate(() => {
      const names = Object.getOwnPropertyNames(window)
      const api = window.studyBuilder
      const popup = window.open("https://example.com/")
      return {
        process: names.includes("process"),
        require: names.includes("require"),
        electron: names.includes("electron"),
        popupWasNull: popup === null,
        topLevelApi: api === undefined ? [] : Object.keys(api).sort(),
        testSurface: api === undefined
          ? []
          : JSON.stringify(api).match(/STUDY_BUILDER_TEST|inject/giu) ?? [],
      }
    })
    expect(surface).toEqual({
      process: false,
      require: false,
      electron: false,
      popupWasNull: true,
      topLevelApi: [
        "appState",
        "assistant",
        "environment",
        "file",
        "navigation",
        "provider",
        "terminal",
        "wiki",
        "workspace",
      ],
      testSurface: [],
    })
    await expect.poll(() => first.app.windows().length).toBe(1)
    expect(first.root).not.toBe(secondSandbox.root)
    expect((await stat(first.root)).isDirectory()).toBe(true)
    expect((await stat(secondSandbox.root)).isDirectory()).toBe(true)
  } finally {
    try {
      await closeCleanly(first)
    } finally {
      await rm(secondSandbox.root, { recursive: true, force: true })
      await expect(access(secondSandbox.root)).rejects.toMatchObject({
        code: "ENOENT",
      })
    }
  }
})
