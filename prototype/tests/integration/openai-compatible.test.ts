import { createServer, type RequestListener } from "node:http"
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { createProviderHandlers } from "../../electron/ipc/register-provider-handlers.js"
import {
  streamOpenAiCompatible,
  type ProviderStreamEvent,
} from "../../electron/provider/openai-compatible.js"
import { ProviderConfigStore } from "../../electron/provider/provider-config.js"
import { SecretVault } from "../../electron/provider/secret-vault.js"

const SECRET = "integration-secret-42"
const servers: ReturnType<typeof createServer>[] = []
const fixtureRoots: string[] = []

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
    [
      ...servers.splice(0).map(
      (server) => new Promise<void>((resolve) => server.close(() => resolve())),
      ),
      ...fixtureRoots.splice(0).map(async (root) => await rm(root, {
        recursive: true,
        force: true,
      })),
    ],
  )
})

describe("streamOpenAiCompatible", () => {
  it("parses split UTF8 multiline comments and DONE with one terminal event", async () => {
    // Given a local SSE server splitting a Korean UTF-8 code point
    const receipt: {
      authorization: string | undefined
      path: string | undefined
      body: Record<string, unknown> | undefined
    } = { authorization: undefined, path: undefined, body: undefined }
    const baseUrl = await serverFor((request, response) => {
      receipt.authorization = request.headers.authorization
      receipt.path = request.url
      const chunks: Buffer[] = []
      request.on("data", (chunk) => chunks.push(Buffer.from(chunk)))
      request.on("end", () => {
        receipt.body = JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>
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
      reasoningEffort: "high",
      onEvent: (event) => events.push(event),
    })

    // Then content and exactly one terminal event are emitted
    expect(events.filter((event) => event.kind === "done")).toHaveLength(1)
    expect(events.filter((event) => event.kind === "chunk").map((event) => event.text).join("")).toBe("안녕")
    expect(receipt).toEqual({
      authorization: `Bearer ${SECRET}`,
      path: "/v1/chat/completions",
      body: expect.objectContaining({ reasoning_effort: "high" }),
    })
  })

  it.each([
    [401, "auth"],
    [429, "rate-limit"],
    [500, "server"],
  ] as const)("maps HTTP %s to one safe error event", async (status, failureKind) => {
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
    expect(events).toEqual([{ kind: "error", failureKind }])
    expect(JSON.stringify(events)).not.toContain(SECRET)
  })

  it("rejects malformed SSE with one terminal event", async () => {
    // Given a stream containing malformed JSON
    const baseUrl = await serverFor((_request, response) => {
      response.writeHead(200, { "content-type": "text/event-stream" })
      response.end("data: {malformed}\n\n")
    })
    const events: ProviderStreamEvent[] = []

    // When a bounded adapter consumes it
    await streamOpenAiCompatible({
      baseUrl,
      model: "fixture-model",
      key: SECRET,
      messages: [{ role: "user", content: "ping" }],
      timeoutMs: 2_000,
      maxBytes: 4_096,
      onEvent: (event) => events.push(event),
    })

    // Then processing terminates once with a safe error
    expect(events).toEqual([{ kind: "error", failureKind: "protocol" }])
  })

  it("rejects an oversized SSE chunk before parsing it", async () => {
    // Given a valid event larger than the configured byte limit
    const baseUrl = await serverFor((_request, response) => {
      response.writeHead(200, { "content-type": "text/event-stream" })
      response.end(
        `data: {"choices":[{"delta":{"content":"${"x".repeat(2_000)}"}}]}\n\n`,
      )
    })
    const events: ProviderStreamEvent[] = []

    // When the bounded adapter receives the chunk
    await streamOpenAiCompatible({
      baseUrl,
      model: "fixture-model",
      key: SECRET,
      messages: [{ role: "user", content: "ping" }],
      timeoutMs: 2_000,
      maxBytes: 1_024,
      onEvent: (event) => events.push(event),
    })

    // Then the byte bound produces one protocol failure
    expect(events).toEqual([{ kind: "error", failureKind: "protocol" }])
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
    expect(events).toEqual([{ kind: "error", failureKind: "timeout" }])
  })
})

describe("provider test handler", () => {
  it("lists saved OpenAI-compatible models without exposing the API key", async () => {
    const root = await mkdtemp(join(tmpdir(), "study-builder-provider-models-"))
    fixtureRoots.push(root)
    const store = new ProviderConfigStore({
      directory: root,
      vault: new SecretVault({
        directory: root,
        encryption: {
          isEncryptionAvailable: () => true,
          encryptString: (value) => Buffer.from(value, "utf8"),
          decryptString: (value) => value.toString("utf8"),
        },
      }),
    })
    let authorization: string | undefined
    const baseUrl = await serverFor((request, response) => {
      authorization = request.headers.authorization
      response.writeHead(200, { "content-type": "application/json" })
      response.end(JSON.stringify({ data: [{ id: "gpt-z" }, { id: "gpt-a" }] }))
    })
    const provider = await store.save({
      name: "models",
      type: "openai-compatible",
      baseUrl,
      model: "gpt-a",
      apiKey: SECRET,
      persistKey: false,
      sessionOnlyConfirmed: true,
    })

    const result = await createProviderHandlers({ store })["provider.listModels"](
      { providerId: provider.id },
      7,
    )

    expect(result).toEqual({ ok: true, value: { models: ["gpt-a", "gpt-z"] } })
    expect(authorization).toBe(`Bearer ${SECRET}`)
    expect(JSON.stringify(result)).not.toContain(SECRET)
  })

  it.each([
    [401, false],
    [429, true],
    [500, true],
  ])("preserves HTTP %s retryability at the public boundary", async (status, retryable) => {
    // Given a saved provider whose local endpoint returns a classified failure
    const root = await mkdtemp(join(tmpdir(), "study-builder-provider-handler-"))
    fixtureRoots.push(root)
    const store = new ProviderConfigStore({
      directory: root,
      vault: new SecretVault({
        directory: root,
        encryption: {
          isEncryptionAvailable: () => true,
          encryptString: (value) =>
            Buffer.from(Buffer.from(value, "utf8").toString("base64"), "ascii"),
          decryptString: (value) =>
            Buffer.from(value.toString("ascii"), "base64").toString("utf8"),
        },
      }),
    })
    const baseUrl = await serverFor((_request, response) => {
      response.writeHead(status)
      response.end()
    })
    const provider = await store.save({
      name: "handler",
      type: "openai-compatible",
      baseUrl,
      model: "fixture-model",
      apiKey: SECRET,
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    const keyFiles = (await readdir(root)).filter((name) => name.endsWith(".key"))
    expect(keyFiles).toHaveLength(1)
    const encrypted = await Promise.all(
      keyFiles.map(async (name) => await readFile(join(root, name))),
    )
    expect(encrypted.some((value) => value.includes(Buffer.from(SECRET)))).toBe(false)

    // When the real provider handler performs its connection test
    const result = await createProviderHandlers({ store })["provider.test"](
      { providerId: provider.id, requestId: `request-${status}` },
      7,
    )

    // Then the public safe error retains only the intended retryability
    expect(result).toEqual({
      ok: false,
      error: {
        code: "PROVIDER_ERROR",
        message: "제공자 요청에 실패했습니다.",
        retryable,
      },
    })
  })
})
