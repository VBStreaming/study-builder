import assert from "node:assert/strict"
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"

import { ConversationService } from "../dist/electron/assistant/conversation-service.js"
import { FileSystemService } from "../dist/electron/workspace/filesystem-service.js"

test("builds generic bounded context and keeps follow-up conversation history", async () => {
  const root = await mkdtemp(join(tmpdir(), "study-builder-assistant-"))
  try {
    await mkdir(join(root, "src"))
    await writeFile(join(root, "src", "app.txt"), "service implementation")
    await writeFile(join(root, ".env"), "SECRET=do-not-send")
    const files = new FileSystemService({ currentRoot: () => root }, async () => {})
    const provider = {
      complete: async ({ messages, context }) => ({
        ok: true,
        value: `${messages.at(-1).content} | ${context.files.map((file) => file.relativePath).join(",")}`,
      }),
    }
    const conversation = new ConversationService(provider, files)

    const first = await conversation.ask({ question: "Explain this project", terminalOutput: "npm test output" })
    assert.equal(first.ok, true)
    if (!first.ok) return
    assert.equal(first.value.message.content, "Explain this project | src/app.txt")
    assert.equal(first.value.context.files.some((file) => file.relativePath === ".env"), false)

    const second = await conversation.ask({ question: "What did you just explain?", selectedText: "service" })
    assert.equal(second.ok, true)
    if (!second.ok) return
    assert.equal(second.value.history.length, 4)
    assert.equal(second.value.context.selectedText, "service")
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("rejects empty and overlapping assistant requests", async () => {
  const root = await mkdtemp(join(tmpdir(), "study-builder-assistant-"))
  try {
    const files = new FileSystemService({ currentRoot: () => root }, async () => {})
    let resolveProvider
    let providerStartedResolve
    const providerStarted = new Promise((resolve) => { providerStartedResolve = resolve })
    const provider = {
      complete: () => {
        providerStartedResolve()
        return new Promise((resolve) => { resolveProvider = resolve })
      },
    }
    const conversation = new ConversationService(provider, files)
    assert.equal((await conversation.ask({ question: " " })).error.code, "INVALID_INPUT")
    const pending = conversation.ask({ question: "first" })
    assert.equal((await conversation.ask({ question: "second" })).error.code, "BUSY")
    await providerStarted
    resolveProvider({ ok: true, value: "done" })
    assert.equal((await pending).ok, true)
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
