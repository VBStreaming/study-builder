import assert from "node:assert/strict"
import { mkdtemp, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { test } from "node:test"

import { ConversationService } from "../dist/electron/assistant/conversation-service.js"
import { FileSystemService } from "../dist/electron/workspace/filesystem-service.js"

test("keeps a cancelled request busy until its provider settles", async () => {
  const root = await mkdtemp(join(tmpdir(), "study-builder-assistant-cancel-race-"))
  let settleCancelled
  try {
    const files = new FileSystemService({ currentRoot: () => root }, async () => {})
    const providerCalls = []
    let abortObserved = false
    let providerStartedResolve
    const providerStarted = new Promise((resolve) => { providerStartedResolve = resolve })
    const provider = {
      complete: ({ messages, signal }) => {
        providerCalls.push(messages)
        if (providerCalls.length > 1) return Promise.resolve({ ok: true, value: "saved answer" })
        providerStartedResolve()
        return new Promise((resolve) => {
          settleCancelled = () => resolve({ ok: false, error: { code: "CANCELLED", message: "cancelled", retryable: false } })
          signal.addEventListener("abort", () => { abortObserved = true }, { once: true })
        })
      },
    }
    const conversation = new ConversationService(provider, files)

    const first = conversation.ask({ question: "cancel this" })
    await providerStarted
    conversation.cancel()
    assert.equal(abortObserved, true)

    const second = await conversation.ask({ question: "must wait" })
    assert.equal(second.ok, false)
    if (!second.ok) assert.equal(second.error.code, "BUSY")
    assert.equal(providerCalls.length, 1)

    settleCancelled()
    const cancelled = await first
    assert.equal(cancelled.ok, false)

    const later = await conversation.ask({ question: "keep this" })
    assert.equal(later.ok, true)
    if (!later.ok) return
    assert.deepEqual(later.value.history, [
      { role: "user", content: "keep this" },
      { role: "assistant", content: "saved answer" },
    ])
    assert.deepEqual(conversation.historySnapshot(), later.value.history)
  } finally {
    settleCancelled?.()
    await rm(root, { recursive: true, force: true })
  }
})
