import { createServer } from "node:http"
import { afterEach, describe, expect, it } from "vitest"
import {
  AssistantService,
  type AssistantEndEvent,
} from "../../electron/assistant/assistant-service.js"

const servers: Array<ReturnType<typeof createServer>> = []
const prompt = JSON.stringify({
  question: "fixture-question",
  page: "fixture-page",
  step: "fixture-step",
  terminalSummary: "fixture-terminal",
})

async function provider(keepOpen = false) {
  const receipts: string[] = []
  const server = createServer((request, response) => {
    let body = ""
    request.setEncoding("utf8")
    request.on("data", (chunk: string) => {
      body += chunk
    })
    request.on("end", () => {
      const parsed: unknown = JSON.parse(body)
      if (
        typeof parsed === "object"
        && parsed !== null
        && "messages" in parsed
        && Array.isArray(parsed.messages)
      ) {
        const message = parsed.messages.at(-1)
        if (
          typeof message === "object"
          && message !== null
          && "content" in message
          && typeof message.content === "string"
        ) {
          receipts.push(message.content)
        }
      }
      response.writeHead(200, { "content-type": "text/event-stream" })
      response.write(`data: ${JSON.stringify({
        choices: [{ delta: { content: "chunk" } }],
      })}\n\n`)
      if (!keepOpen) response.end("data: [DONE]\n\n")
    })
  })
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const address = server.address()
  if (address === null || typeof address === "string") {
    throw new Error("fixture provider unavailable")
  }
  return {
    receipts,
    connect: async () => ({
      baseUrl: `http://127.0.0.1:${address.port}/v1`,
      model: "fixture",
      key: "fixture-key",
    }),
  }
}

function reader(state: { content: string; revision: number }) {
  return async ({ relativePath }: { readonly relativePath: string }) => ({
    ok: true as const,
    value: { relativePath, content: state.content, revision: state.revision },
  })
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => {
    server.closeAllConnections()
    return new Promise<void>((resolve) => server.close(() => resolve()))
  }))
})

describe("assistant service trust boundaries", () => {
  it("keeps an owner-scoped token after a mismatched owner attempt and consumes it once", async () => {
    // Given: owner 7 previewed one exact context.
    const fake = await provider()
    const state = { content: "old\n", revision: 4 }
    const terminal = new Promise<AssistantEndEvent>((resolve) => {
      const service = new AssistantService({
        readFile: reader(state),
        provider: fake.connect,
        emitChunk: () => undefined,
        emitEnd: (_ownerId, event) => resolve(event),
      })
      void (async () => {
        const preview = await service.preview(7, {
          relativePath: "src/main.ts",
          prompt,
        })
        if (!preview.ok) return

        // When: another owner guesses the token before its owner uses it.
        const mismatched = await service.start(8, {
          previewToken: preview.value.previewToken,
          requestId: "wrong-owner",
        })
        const accepted = await service.start(7, {
          previewToken: preview.value.previewToken,
          requestId: "right-owner",
        })
        const reused = await service.start(7, {
          previewToken: preview.value.previewToken,
          requestId: "reused",
        })

        // Then: mismatch is inert, the owner gets one use, and reuse is denied.
        expect(mismatched).toMatchObject({
          ok: false,
          error: { code: "PERMISSION_DENIED" },
        })
        expect(accepted).toMatchObject({ ok: true })
        expect(reused).toMatchObject({
          ok: false,
          error: { code: "PERMISSION_DENIED" },
        })
      })()
    })
    await expect(terminal).resolves.toEqual({
      requestId: "right-owner",
      outcome: "completed",
    })
    expect(fake.receipts).toHaveLength(1)
  })

  it("expires a preview at the exact TTL boundary and consumes the expired token", async () => {
    // Given: a deterministic clock at preview creation.
    const fake = await provider()
    let now = 1_000
    const service = new AssistantService({
      readFile: reader({ content: "old\n", revision: 4 }),
      provider: fake.connect,
      emitChunk: () => undefined,
      emitEnd: () => undefined,
      now: () => now,
    })
    const preview = await service.preview(7, {
      relativePath: "src/main.ts",
      prompt,
    })
    if (!preview.ok) return

    // When: start occurs exactly at expiresAt and is retried.
    now = preview.value.expiresAt
    const expired = await service.start(7, {
      previewToken: preview.value.previewToken,
      requestId: "expired",
    })
    const reused = await service.start(7, {
      previewToken: preview.value.previewToken,
      requestId: "expired-reuse",
    })

    // Then: neither request reaches the provider.
    expect(expired).toMatchObject({
      ok: false,
      error: { code: "PERMISSION_DENIED" },
    })
    expect(reused).toMatchObject({
      ok: false,
      error: { code: "PERMISSION_DENIED" },
    })
    expect(fake.receipts).toEqual([])
  })

  it.each([
    ["content", { content: "changed\n", revision: 4 }],
    ["revision", { content: "old\n", revision: 5 }],
  ])("rejects a re-read conflict after the file %s changes", async (_kind, changed) => {
    // Given: a preview of revision 4 and its exact bytes.
    const fake = await provider()
    const state = { content: "old\n", revision: 4 }
    const service = new AssistantService({
      readFile: reader(state),
      provider: fake.connect,
      emitChunk: () => undefined,
      emitEnd: () => undefined,
    })
    const preview = await service.preview(7, {
      relativePath: "src/main.ts",
      prompt,
    })
    if (!preview.ok) return

    // When: file bytes or revision change before confirmed start.
    state.content = changed.content
    state.revision = changed.revision
    const started = await service.start(7, {
      previewToken: preview.value.previewToken,
      requestId: "changed-file",
    })

    // Then: main re-read detects conflict before provider contact.
    expect(started).toMatchObject({
      ok: false,
      error: { code: "CONFLICT" },
    })
    expect(fake.receipts).toEqual([])
  })

  it("cancels an owner request exactly once when its window is disposed", async () => {
    // Given: an active stream for one owner.
    const fake = await provider(true)
    const ends: AssistantEndEvent[] = []
    let resolveChunk: () => void = () => undefined
    const chunked = new Promise<void>((resolve) => {
      resolveChunk = resolve
    })
    const service = new AssistantService({
      readFile: reader({ content: "old\n", revision: 4 }),
      provider: fake.connect,
      emitChunk: () => resolveChunk(),
      emitEnd: (_ownerId, event) => ends.push(event),
    })
    const preview = await service.preview(7, {
      relativePath: "src/main.ts",
      prompt,
    })
    if (!preview.ok) return
    await service.start(7, {
      previewToken: preview.value.previewToken,
      requestId: "window-request",
    })
    await chunked

    // When: main disposes the owner twice during window cleanup.
    service.disposeOwner(7)
    service.disposeOwner(7)

    // Then: the stream gets one terminal cancellation.
    expect(ends).toEqual([
      { requestId: "window-request", outcome: "cancelled" },
    ])
  })
})
