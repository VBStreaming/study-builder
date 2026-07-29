import { createServer, type RequestListener } from "node:http"
import { afterEach, describe, expect, it } from "vitest"
import {
  streamOpenAiCompatible,
  type ProviderStreamEvent,
} from "../../electron/provider/openai-compatible.js"

const SECRET = "integration-secret-42"
const servers: ReturnType<typeof createServer>[] = []

async function serverFor(
  handler: RequestListener,
): Promise<string> {
  const server = createServer(handler)
  servers.push(server)
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve))
  const address = server.address()
  if (address === null || typeof address === "string") {
    throw new Error("Local test server did not expose a TCP address")
  }
  return `http://127.0.0.1:${address.port}/v1`
}

afterEach(async () => {
  await Promise.all(
    servers.splice(0).map(
      (server) => new Promise<void>((resolve) => server.close(() => resolve())),
    ),
  )
})

describe("streamOpenAiCompatible", () => {
  it("parses split UTF8 multiline comments and DONE with one terminal event", async () => {
    // Given a local SSE server splitting a Korean UTF-8 code point
    const receipt: {
      authorization: string | undefined
      path: string | undefined
    } = { authorization: undefined, path: undefined }
    const baseUrl = await serverFor((request, response) => {
      receipt.authorization = request.headers.authorization
      receipt.path = request.url
      response.writeHead(200, { "content-type": "text/event-stream" })
      response.write(": keepalive\n")
      const payload = Buffer.from(
        "data: {\"choices\":\ndata: [{\"delta\":{\"content\":\"안녕\"}}]}\n\n",
      )
      const split = payload.indexOf(Buffer.from("녕")) + 1
      response.write(payload.subarray(0, split))
      response.write(payload.subarray(split))
      response.write("data: [DONE]\n\n")
      response.end()
    })
    const events: ProviderStreamEvent[] = []

    // When the adapter consumes the stream
    await streamOpenAiCompatible({
      baseUrl,
      model: "fixture-model",
      key: SECRET,
      messages: [{ role: "user", content: "ping" }],
      timeoutMs: 2_000,
      maxBytes: 64 * 1_024,
      onEvent: (event) => events.push(event),
    })

    // Then content and exactly one terminal event are emitted
    expect(events.filter((event) => event.kind === "done")).toHaveLength(1)
    expect(events.filter((event) => event.kind === "chunk").map((event) => event.text).join("")).toBe("안녕")
    expect(receipt).toEqual({
      authorization: `Bearer ${SECRET}`,
      path: "/v1/chat/completions",
    })
  })

  it.each([401, 429, 500])("maps HTTP %s to one safe error event", async (status) => {
    // Given a local provider error containing sensitive raw text
    const baseUrl = await serverFor((_request, response) => {
      response.writeHead(status, { "content-type": "application/json" })
      response.end(`raw:${SECRET}`)
    })
    const events: ProviderStreamEvent[] = []

    // When the adapter sends a request
    await streamOpenAiCompatible({
      baseUrl,
      model: "fixture-model",
      key: SECRET,
      messages: [{ role: "user", content: "ping" }],
      timeoutMs: 2_000,
      maxBytes: 64 * 1_024,
      onEvent: (event) => events.push(event),
    })

    // Then one redacted terminal error is emitted
    expect(events).toEqual([{ kind: "error", code: "PROVIDER_ERROR" }])
    expect(JSON.stringify(events)).not.toContain(SECRET)
  })

  it("rejects malformed and oversized SSE with one terminal event", async () => {
    // Given a stream with malformed JSON followed by excess content
    const baseUrl = await serverFor((_request, response) => {
      response.writeHead(200, { "content-type": "text/event-stream" })
      response.end(`data: {malformed}\n\ndata: ${"x".repeat(2_000)}\n\n`)
    })
    const events: ProviderStreamEvent[] = []

    // When a bounded adapter consumes it
    await streamOpenAiCompatible({
      baseUrl,
      model: "fixture-model",
      key: SECRET,
      messages: [{ role: "user", content: "ping" }],
      timeoutMs: 2_000,
      maxBytes: 1_024,
      onEvent: (event) => events.push(event),
    })

    // Then processing terminates once with a safe error
    expect(events).toEqual([{ kind: "error", code: "PROVIDER_ERROR" }])
  })

  it("supports timeout and user cancellation without duplicate terminal events", async () => {
    // Given a provider that never completes
    const baseUrl = await serverFor((_request, response) => {
      response.writeHead(200, { "content-type": "text/event-stream" })
      response.write(": waiting\n\n")
    })
    const events: ProviderStreamEvent[] = []
    const controller = new AbortController()
    controller.abort()

    // When a cancelled request starts
    await streamOpenAiCompatible({
      baseUrl,
      model: "fixture-model",
      key: SECRET,
      messages: [{ role: "user", content: "ping" }],
      timeoutMs: 10,
      maxBytes: 1_024,
      signal: controller.signal,
      onEvent: (event) => events.push(event),
    })

    // Then cancellation is the only terminal event
    expect(events).toEqual([{ kind: "cancelled" }])
  })

  it("times out a stalled stream with one safe terminal event", async () => {
    // Given a provider stream that stalls after headers
    const baseUrl = await serverFor((_request, response) => {
      response.writeHead(200, { "content-type": "text/event-stream" })
      response.write(": waiting\n\n")
    })
    const events: ProviderStreamEvent[] = []

    // When its request deadline expires
    await streamOpenAiCompatible({
      baseUrl,
      model: "fixture-model",
      key: SECRET,
      messages: [{ role: "user", content: "ping" }],
      timeoutMs: 10,
      maxBytes: 1_024,
      onEvent: (event) => events.push(event),
    })

    // Then timeout is one redacted terminal failure
    expect(events).toEqual([{ kind: "error", code: "PROVIDER_ERROR" }])
  })
})
