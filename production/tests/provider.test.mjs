import assert from "node:assert/strict"
import { createServer } from "node:http"
import { test } from "node:test"

import { OpenAICompatibleProvider } from "../dist/electron/provider/openai-compatible-provider.js"

test("sends free-form conversation and bounded context through a provider boundary", async () => {
  let requestBody
  let authorization
  const server = createServer((request, response) => {
    authorization = request.headers.authorization
    let body = ""
    request.on("data", (chunk) => { body += chunk })
    request.on("end", () => {
      requestBody = JSON.parse(body)
      response.setHeader("content-type", "application/json")
      response.end(JSON.stringify({ choices: [{ message: { content: "generic answer" } }] }))
    })
  })
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
  try {
    const address = server.address()
    const provider = new OpenAICompatibleProvider({
      endpoint: `http://127.0.0.1:${address.port}`,
      model: "local-test-model",
      apiKey: async () => "secret-never-rendered",
    })
    const result = await provider.complete({
      messages: [{ role: "user", content: "Explain the service" }],
      context: { tree: ["src/app.py"], files: [{ relativePath: "src/app.py", content: "print('ok')" }], selectedText: null, terminalOutput: "" },
      signal: new AbortController().signal,
    })
    assert.deepEqual(result, { ok: true, value: "generic answer" })
    assert.equal(authorization, "Bearer secret-never-rendered")
    assert.equal(requestBody.model, "local-test-model")
    assert.equal(requestBody.messages.at(-1).content, "Explain the service")
    assert.match(requestBody.messages[0].content, /src\/app\.py/u)
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})

test("maps provider authentication and rate limit failures to safe errors", async () => {
  const provider = new OpenAICompatibleProvider({ endpoint: "http://127.0.0.1:1", model: "model", apiKey: async () => null })
  assert.deepEqual(await provider.complete({ messages: [], context: { tree: [], files: [], selectedText: null, terminalOutput: "" }, signal: new AbortController().signal }), {
    ok: false,
    error: { code: "AUTH", message: "AI Provider 인증이 필요합니다.", retryable: false },
  })
})

test("parses OpenAI-compatible SSE deltas and preserves their order", async () => {
  const server = createServer((_request, response) => {
    response.writeHead(200, { "content-type": "text/event-stream" })
    response.write('data: {"choices":[{"delta":{"content":"first"}}]}\n\n')
    response.write('data: {"choices":[{"delta":{"content":" second"}}]}\n\n')
    response.end("data: [DONE]\n\n")
  })
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve))
  try {
    const address = server.address()
    const provider = new OpenAICompatibleProvider({
      endpoint: `http://127.0.0.1:${address.port}`,
      model: "stream-model",
      apiKey: async () => "stream-key",
    })
    const deltas = []
    const result = await provider.stream(
      { messages: [{ role: "user", content: "stream" }], context: { tree: [], files: [], selectedText: null, terminalOutput: "" }, signal: new AbortController().signal },
      (delta) => deltas.push(delta),
    )
    assert.deepEqual(result, { ok: true, value: "first second" })
    assert.deepEqual(deltas, ["first", " second"])
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  }
})
