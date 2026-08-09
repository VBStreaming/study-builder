import assert from "node:assert/strict"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"

import { ConversationService } from "../dist/electron/assistant/conversation-service.js"
import { FileSystemService } from "../dist/electron/workspace/filesystem-service.js"

test("does not commit a retryable failed user turn to later conversation history", async () => {
  const root = await mkdtemp(join(tmpdir(), "study-builder-assistant-history-"))
  try {
    const files = new FileSystemService({ currentRoot: () => root }, async () => {})
    const providerCalls = []
    const provider = {
      complete: async ({ messages }) => {
        providerCalls.push(messages)
        return providerCalls.length === 1
          ? { ok: false, error: { code: "NETWORK", message: "retry", retryable: true } }
          : { ok: true, value: "saved answer" }
      },
    }
    const conversation = new ConversationService(provider, files)

    const failed = await conversation.ask({ question: "retry this" })
    assert.equal(failed.ok, false)
    assert.deepEqual(conversation.historySnapshot(), [])

    const followUp = await conversation.ask({ question: "keep this" })
    assert.equal(followUp.ok, true)
    if (!followUp.ok) return
    assert.deepEqual(providerCalls.at(-1), [{ role: "user", content: "keep this" }])
    assert.deepEqual(followUp.value.history, [
      { role: "user", content: "keep this" },
      { role: "assistant", content: "saved answer" },
    ])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})

test("does not commit a cancelled user turn to later conversation history", async () => {
  const root = await mkdtemp(join(tmpdir(), "study-builder-assistant-history-"))
  try {
    const files = new FileSystemService({ currentRoot: () => root }, async () => {})
    const providerCalls = []
    let providerStartedResolve
    const providerStarted = new Promise((resolve) => { providerStartedResolve = resolve })
    const provider = {
      complete: ({ messages, signal }) => {
        providerCalls.push(messages)
        if (providerCalls.length > 1) return Promise.resolve({ ok: true, value: "saved answer" })
        providerStartedResolve()
        return new Promise((resolve) => {
          signal.addEventListener("abort", () => {
            resolve({ ok: false, error: { code: "CANCELLED", message: "cancelled", retryable: false } })
          }, { once: true })
        })
      },
    }
    const conversation = new ConversationService(provider, files)

    const pending = conversation.ask({ question: "cancel this" })
    await providerStarted
    conversation.cancel()
    const cancelled = await pending
    assert.equal(cancelled.ok, false)
    assert.deepEqual(conversation.historySnapshot(), [])

    const followUp = await conversation.ask({ question: "keep this" })
    assert.equal(followUp.ok, true)
    if (!followUp.ok) return
    assert.deepEqual(providerCalls.at(-1), [{ role: "user", content: "keep this" }])
    assert.deepEqual(followUp.value.history, [
      { role: "user", content: "keep this" },
      { role: "assistant", content: "saved answer" },
    ])
  } finally {
    await rm(root, { recursive: true, force: true })
  }
})
