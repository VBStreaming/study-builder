import { createServer } from "node:http"
import { afterEach, describe, expect, it } from "vitest"
import {
  AssistantService,
  type AssistantEndEvent,
} from "../../electron/assistant/assistant-service.js"

const servers: Array<ReturnType<typeof createServer>> = []

async function fakeProvider(
  responseChunks: readonly string[],
  keepOpen = false,
) {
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
      for (const chunk of responseChunks) {
        response.write(`data: ${JSON.stringify({
          choices: [{ delta: { content: chunk } }],
        })}\n\n`)
      }
      if (!keepOpen) response.end("data: [DONE]\n\n")
    })
  })
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const address = server.address()
  if (address === null || typeof address === "string") {
    throw new Error("fake provider address unavailable")
  }
  return {
    receipts,
    provider: async () => ({
      baseUrl: `http://127.0.0.1:${address.port}/v1`,
      model: "fixture",
      key: "fixture-key",
    }),
  }
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => {
    server.closeAllConnections()
    return new Promise<void>((resolve) => server.close(() => resolve()))
  }))
})

describe("assistant service", () => {
  it("previews only text that still exists in the stored wiki block", async () => {
    const service = new AssistantService({
      readFile: async () => ({ ok: false, error: { code: "UNAVAILABLE", message: "unavailable", retryable: false } }),
      readWikiDocument: async () => ({
        revision: 3,
        document: {
          id: "economics-inflation",
          bookId: "economics",
          title: "03-2. 기준금리",
          blocks: [{ id: "definition", type: "paragraph", content: "기준금리는 시장 금리의 출발점입니다." }],
          kind: "course",
          readOnly: true,
          parentId: null,
          order: 1,
          chapterLabel: null,
          objective: null,
          readingMinutes: null,
          practiceUnitIds: [],
        },
      }),
      provider: async () => ({ baseUrl: "http://127.0.0.1", model: "fixture", key: "fixture" }),
      emitChunk: () => undefined,
      emitEnd: () => undefined,
    })

    const approved = await service.previewWiki(1, {
      documentId: "economics-inflation",
      blockId: "definition",
      selectedText: "시장 금리의 출발점",
      question: "왜 출발점인가요?",
    })
    const stale = await service.previewWiki(1, {
      documentId: "economics-inflation",
      blockId: "definition",
      selectedText: "저장소에 없는 문장",
      question: "왜 그런가요?",
    })

    expect(approved).toMatchObject({ ok: true, value: { manifest: { page: "03-2. 기준금리" } } })
    expect(stale).toMatchObject({ ok: false, error: { code: "CONFLICT" } })
  })

  it("sends exactly the user-confirmed preview snapshot and orders request chunks", async () => {
    // Given: a local provider and a selected Task-8 file.
    const fake = await fakeProvider(["첫째", "둘째"])
    const selectedFile = {
      relativePath: "src/main.ts",
      revision: 4,
      content: "export const value = '한글'\n",
    }
    const contextInput = {
      question: "fixture-question",
      page: "fixture-page",
      step: "fixture-step",
      terminalSummary: "fixture-terminal",
    }
    const expectedSnapshot = {
      question: contextInput.question,
      page: contextInput.page,
      step: contextInput.step,
      conversation: [],
      selectedFile,
      relatedFiles: [],
      terminalSummary: contextInput.terminalSummary,
    }
    const chunks: Array<{ requestId: string; sequence: number; text: string }> = []
    const ends: AssistantEndEvent[] = []
    const ended = new Promise<AssistantEndEvent>((resolve) => {
      const service = new AssistantService({
        readFile: async ({ relativePath }) => ({
          ok: true,
          value: {
            relativePath,
            content: selectedFile.content,
            revision: selectedFile.revision,
          },
        }),
        provider: fake.provider,
        emitChunk: (_ownerId, event) => chunks.push(event),
        emitEnd: (_ownerId, event) => {
          ends.push(event)
          resolve(event)
        },
      })
      void (async () => {
        const preview = await service.preview(9, {
          relativePath: selectedFile.relativePath,
          prompt: JSON.stringify(contextInput),
        })
        expect(preview.ok).toBe(true)
        if (!preview.ok) return
        const started = await service.start(9, {
          previewToken: preview.value.previewToken,
          requestId: "request_1",
        })
        expect(started).toEqual({
          ok: true,
          value: { requestId: "request_1" },
        })
        await ended
        const sent = fake.receipts[0] ?? ""
        const sentSnapshot = JSON.parse(sent)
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
        expect(Buffer.byteLength(sent, "utf8")).toBe(preview.value.byteCount)
      })()
    })

    // When: the confirmed request completes.
    const terminal = await ended

    // Then: chunks are isolated, ordered, and followed by one terminal event.
    expect(chunks).toEqual([
      { requestId: "request_1", sequence: 0, text: "첫째" },
      { requestId: "request_1", sequence: 1, text: "둘째" },
    ])
    expect(terminal).toEqual({
      requestId: "request_1",
      outcome: "completed",
    })
    expect(ends).toEqual([terminal])
  })

  it("accepts only a bounded proposal for the approved file revision", async () => {
    // Given: a provider response with one machine proposal.
    const proposal = {
      relativePath: "src/main.ts",
      baseRevision: 4,
      replacement: "export const value = true\n",
    }
    const fake = await fakeProvider([
      `설명\n<study-builder-proposal>${JSON.stringify(proposal)}</study-builder-proposal>`,
    ])
    let resolveEnd: (event: AssistantEndEvent) => void = () => undefined
    const ended = new Promise<AssistantEndEvent>((resolve) => {
      resolveEnd = resolve
    })
    const service = new AssistantService({
      readFile: async ({ relativePath }) => ({
        ok: true,
        value: { relativePath, content: "old\n", revision: 4 },
      }),
      provider: fake.provider,
      emitChunk: () => undefined,
      emitEnd: (_ownerId, event) => resolveEnd(event),
    })
    const preview = await service.preview(2, {
      relativePath: "src/main.ts",
      prompt: JSON.stringify({
        question: "",
        page: "페이지",
        step: "단계",
        terminalSummary: "",
      }),
    })

    // When: the approved request completes.
    if (preview.ok) {
      await service.start(2, {
        previewToken: preview.value.previewToken,
        requestId: "request_2",
      })
    }
    const terminal = await ended

    // Then: the proposal is returned as inert data, scoped to that snapshot.
    expect(terminal).toEqual({
      requestId: "request_2",
      outcome: "completed",
      proposal,
    })
  })

  it("cancels a superseded request and emits one terminal event per request", async () => {
    // Given: a provider that keeps each stream open until main aborts it.
    const fake = await fakeProvider(["partial"], true)
    const ends: AssistantEndEvent[] = []
    let resolveChunk: () => void = () => undefined
    let chunked = new Promise<void>((resolve) => {
      resolveChunk = resolve
    })
    const service = new AssistantService({
      readFile: async ({ relativePath }) => ({
        ok: true,
        value: { relativePath, content: "old\n", revision: 4 },
      }),
      provider: fake.provider,
      emitChunk: () => resolveChunk(),
      emitEnd: (_ownerId, event) => ends.push(event),
    })
    const context = {
      relativePath: "src/main.ts",
      prompt: JSON.stringify({
        question: "",
        page: "페이지",
        step: "단계",
        terminalSummary: "",
      }),
    }
    const first = await service.preview(2, context)
    const second = await service.preview(2, context)

    // When: a second request supersedes the first and the user cancels it.
    if (first.ok) {
      await service.start(2, {
        previewToken: first.value.previewToken,
        requestId: "request_old",
      })
    }
    await chunked
    chunked = new Promise<void>((resolve) => {
      resolveChunk = resolve
    })
    if (second.ok) {
      await service.start(2, {
        previewToken: second.value.previewToken,
        requestId: "request_new",
      })
    }
    await chunked
    const cancelled = service.cancel(2, { requestId: "request_new" })
    const repeated = service.cancel(2, { requestId: "request_new" })

    // Then: request IDs remain isolated and each has exactly one terminal event.
    expect(cancelled).toMatchObject({ ok: true, value: { cancelled: true } })
    expect(repeated).toMatchObject({ ok: true, value: { cancelled: false } })
    expect(ends).toEqual([
      { requestId: "request_old", outcome: "cancelled" },
      { requestId: "request_new", outcome: "cancelled" },
    ])
  })
})
