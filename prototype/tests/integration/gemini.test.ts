import { afterEach, describe, expect, it, vi } from "vitest"
import { streamGemini } from "../../electron/provider/gemini.js"
import type { ProviderStreamEvent } from "../../electron/provider/openai-compatible.js"

const originalFetch = globalThis.fetch

afterEach(() => {
  vi.restoreAllMocks()
  globalThis.fetch = originalFetch
})

describe("streamGemini", () => {
  it("uses the Gemini SSE contract and emits text chunks without putting the key in the URL", async () => {
    let requestUrl = ""
    let requestInit: RequestInit | undefined
    globalThis.fetch = vi.fn(async (input, init) => {
      requestUrl = String(input)
      requestInit = init
      const body = [
        'data: {"candidates":[{"content":{"parts":[{"text":"pong"}]}}]}',
        "",
        'data: {"candidates":[{"content":{"parts":[{"text":"!"}]}}]}',
        "",
      ].join("\n")
      return new Response(body, {
        status: 200,
        headers: { "content-type": "text/event-stream" },
      })
    }) as typeof fetch
    const events: ProviderStreamEvent[] = []

    await streamGemini({
      baseUrl: "https://generativelanguage.googleapis.com/v1beta",
      model: "gemini-test",
      key: "gemini-secret",
      messages: [
        { role: "system", content: "system rule" },
        { role: "user", content: "ping" },
      ],
      timeoutMs: 5_000,
      maxBytes: 64 * 1_024,
      onEvent: (event) => events.push(event),
    })

    expect(requestUrl).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-test:streamGenerateContent?alt=sse")
    expect(requestUrl).not.toContain("gemini-secret")
    expect(new Headers(requestInit?.headers).get("x-goog-api-key")).toBe("gemini-secret")
    expect(JSON.parse(String(requestInit?.body))).toEqual({
      systemInstruction: { parts: [{ text: "system rule" }] },
      contents: [{ role: "user", parts: [{ text: "ping" }] }],
    })
    expect(events).toEqual([
      { kind: "chunk", text: "pong" },
      { kind: "chunk", text: "!" },
      { kind: "done" },
    ])
  })

  it.each([
    [401, "auth"],
    [429, "rate-limit"],
    [503, "server"],
    [400, "protocol"],
  ] as const)("classifies HTTP %s as %s", async (status, failureKind) => {
    globalThis.fetch = vi.fn(async () => new Response(null, { status })) as typeof fetch
    const events: ProviderStreamEvent[] = []

    await streamGemini({
      baseUrl: "https://generativelanguage.googleapis.com/v1beta",
      model: "gemini-test",
      key: "secret",
      messages: [{ role: "user", content: "ping" }],
      timeoutMs: 5_000,
      maxBytes: 64 * 1_024,
      onEvent: (event) => events.push(event),
    })

    expect(events).toEqual([{ kind: "error", failureKind }])
  })
})
