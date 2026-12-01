import { randomUUID } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import { canonicalJson, createHttpProvider, MAX_STAGE_RESPONSE_BYTES, ProviderFault, readHttpProviderEnv } from "@study-builder/core";
import type { ProviderRequest } from "@study-builder/core";

const baseUrl = "https://model.example.invalid/compatible/v1/";
const model = "fixture-model";
const request = {
  stage: "draft", promptVersion: 1,
  input: {
    topic: "REST", chapterId: "chapter-1", facts: [],
    sections: [{
      id: "section-1", conceptId: "resource", conceptLabel: "리소스",
      objectiveId: "identify", objective: "Identify a resource", level: "unknown",
    }],
  },
  repair: { issues: [{ code: "INVALID_TYPE", path: ["sections", 0] }] },
} satisfies ProviderRequest;
const content = "  {\"title\":\"리소스\"}\n";
const reply = JSON.stringify({ choices: [{ finish_reason: "stop", message: { content } }] });
const privateMarker = randomUUID();

function provider(fetch: typeof globalThis.fetch, options: Partial<Parameters<typeof createHttpProvider>[0]> = {}) {
  return createHttpProvider({ baseUrl, model, fetch, ...options });
}

function expectSafeFault(error: unknown, code: ProviderFault["code"]) {
  // Boolean assertions keep the synthetic credential, response and exception out of test output on failure.
  expect(error instanceof ProviderFault).toBe(true);
  const fault = error as ProviderFault;
  expect(fault.code === code && fault.message === code && fault.name === "ProviderFault").toBe(true);
  const fields = Object.getOwnPropertyNames(new ProviderFault(code));
  expect(Object.getOwnPropertyNames(fault).every((field) => fields.includes(field))).toBe(true);
  expect(JSON.stringify(fault).includes(privateMarker) || (fault.stack ?? "").includes(privateMarker)).toBe(false);
}

describe("HTTP adapter", () => {
  it("reads only the two study-builder settings from the supplied environment", () => {
    const keys: PropertyKey[] = [];
    const env = new Proxy({ STUDY_BUILDER_BASE_URL: baseUrl, STUDY_BUILDER_API_KEY: privateMarker }, {
      get(target, key) { keys.push(key); return Reflect.get(target, key); },
    });
    const settings = readHttpProviderEnv(env);
    expect(settings.baseUrl).toBe(baseUrl);
    expect(settings.apiKey === privateMarker).toBe(true);
    expect(keys.sort()).toEqual(["STUDY_BUILDER_API_KEY", "STUDY_BUILDER_BASE_URL"]);
  });

  it.each([false, true])("posts the canonical request to the configured path (bearer supplied: %s)", async (withKey) => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response(reply));
    const adapter = provider(fetch, withKey ? { apiKey: privateMarker } : {});
    await expect(adapter.generate(request)).resolves.toBe(content);
    expect(fetch.mock.calls.length).toBe(1);

    const sent = new Request(...fetch.mock.calls[0]);
    expect(sent.url === baseUrl + "chat/completions").toBe(true);
    expect(sent.method).toBe("POST");
    expect(sent.redirect).toBe("error");
    expect(sent.headers.get("content-type")?.split(";")[0]).toBe("application/json");
    expect(sent.headers.get("authorization") === (withKey ? `Bearer ${privateMarker}` : null)).toBe(true);
    const body = await sent.text();
    expect(body.includes(privateMarker)).toBe(false);
    expect(JSON.parse(body)).toEqual({ model, messages: [{ role: "user", content: canonicalJson(request) }] });
  });

  it.each(["http://127.0.0.1:3131", "http://[::1]:3131", "http://localhost:3131"])(
    "accepts an explicit loopback endpoint at %s", async (baseUrl) => {
      const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response(reply));
      await expect(provider(fetch, { baseUrl }).generate(request)).resolves.toBe(content);
      expect(new Request(...fetch.mock.calls[0]).url).toBe(baseUrl + "/chat/completions");
    },
  );

  it.each([
    ["missing base URL", { baseUrl: undefined }], ["missing model", { model: undefined }],
    ["blank model", { model: "  " }], ["missing fetch", { fetch: undefined }],
    ["relative URL", { baseUrl: "/v1" }], ["non-HTTP scheme", { baseUrl: "ftp://localhost/v1" }],
    ["non-loopback HTTP", { baseUrl: "http://model.example.invalid/v1" }],
    ["lookalike localhost", { baseUrl: "http://localhost.example.invalid/v1" }],
    ["lookalike IPv4 address", { baseUrl: "http://127.0.0.1.attacker.example/v1" }],
    ["embedded username", { baseUrl: "https://user@model.example.invalid/v1" }],
    ["query", { baseUrl: baseUrl + "?mode=local" }],
    ["fragment", { baseUrl: baseUrl + "#v2" }],
    ["empty query", { baseUrl: baseUrl + "?" }], ["empty fragment", { baseUrl: baseUrl + "#" }],
    ["zero timeout", { timeoutMs: 0 }], ["zero byte limit", { maxBytes: 0 }],
  ] as const)("rejects %s before transport", (_label, change) => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    let error: unknown;
    try { provider(fetch, change); } catch (reason) { error = reason; }
    expectSafeFault(error, "INVALID_PROVIDER_INPUT");
    expect(fetch.mock.calls.length).toBe(0);
  });

  it.each([
    [302, "PROVIDER_TRANSPORT"], [307, "PROVIDER_TRANSPORT"],
    [401, "PROVIDER_AUTH"], [429, "PROVIDER_TRANSPORT"],
  ] as const)("reports HTTP %i as a sanitized fault after one request", async (status, code) => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response(privateMarker, {
      status, statusText: privateMarker, headers: { location: "https://other.example.invalid/" },
    }));
    const error = await provider(fetch, { apiKey: privateMarker }).generate(request).catch((reason: unknown) => reason);
    expectSafeFault(error, code);
    expect(fetch.mock.calls.length).toBe(1);
  });

  it("drops a fetch failure's message and cause", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => {
      throw Object.assign(new Error(privateMarker, { cause: new Error(privateMarker) }), { body: privateMarker });
    });
    const error = await provider(fetch).generate(request).catch((reason: unknown) => reason);
    expectSafeFault(error, "PROVIDER_TRANSPORT");
    expect(fetch.mock.calls.length).toBe(1);
  });
});

describe("bounded HTTP responses", () => {
  it("caps a response without Content-Length at the default byte limit", async () => {
    const fetch = async () => new Response(reply.padEnd(MAX_STAGE_RESPONSE_BYTES + 1));
    const error = await provider(fetch).generate(request).catch((reason: unknown) => reason);
    expectSafeFault(error, "PROVIDER_TRANSPORT");
  });

  it("rejects an oversized Content-Length before pulling from the response stream", async () => {
    let pulls = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) { pulls++; controller.close(); },
    }, { highWaterMark: 0 });
    const fetch = async () => new Response(body, { headers: { "content-length": "129" } });
    const error = await provider(fetch, { maxBytes: 128 }).generate(request).catch((reason: unknown) => reason);
    expectSafeFault(error, "PROVIDER_TRANSPORT");
    expect(pulls).toBe(0);
  });

  it.each([undefined, "1"])("stops at the actual byte limit with Content-Length %s", async (length) => {
    const bytes = new TextEncoder().encode(reply);
    const maxBytes = bytes.length - 1;
    let pulls = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls++;
        if (pulls === 1) controller.enqueue(bytes.slice(0, maxBytes));
        else if (pulls === 2) controller.enqueue(bytes.slice(maxBytes));
        else controller.close();
      },
    }, { highWaterMark: 0 });
    const fetch = async () => new Response(body, { headers: length ? { "content-length": length } : {} });
    const error = await provider(fetch, { maxBytes }).generate(request).catch((reason: unknown) => reason);
    expectSafeFault(error, "PROVIDER_TRANSPORT");
    expect(pulls).toBe(2);
  });

  it("decodes split UTF-8 at the exact byte limit", async () => {
    const bytes = new TextEncoder().encode(reply);
    const split = bytes.findIndex((byte) => byte >= 0x80) + 1;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, split));
        controller.enqueue(bytes.slice(split));
        controller.close();
      },
    });
    const fetch = async () => new Response(body);
    await expect(provider(fetch, { maxBytes: bytes.length }).generate(request)).resolves.toBe(content);
  });

  it.each([
    ["invalid JSON", "{"], ["missing choices", "{}"], ["empty choices", '{"choices":[]}'],
    ["missing message", '{"choices":[{}]}'], ["missing content", '{"choices":[{"message":{}}]}'],
    ["non-text content", '{"choices":[{"finish_reason":"stop","message":{"content":[{"text":"partial"}]}}]}'],
    ["refusal", JSON.stringify({ choices: [{ finish_reason: "stop", message: { content, refusal: "refused" } }] })],
    ["filter", JSON.stringify({ choices: [{ finish_reason: "content_filter", message: { content } }] })],
    ["truncation", JSON.stringify({ choices: [{ finish_reason: "length", message: { content } }] })],
  ])("rejects a response containing %s", async (_label, body) => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response(body));
    const error = await provider(fetch).generate(request).catch((reason: unknown) => reason);
    expectSafeFault(error, "PROVIDER_TRANSPORT");
    expect(fetch.mock.calls.length).toBe(1);
  });
});

describe("HTTP cancellation", () => {
  it("skips fetch if the caller has already aborted", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>();
    const error = await provider(fetch).generate(request, AbortSignal.abort(privateMarker)).catch((reason: unknown) => reason);
    expectSafeFault(error, "PROVIDER_ABORTED");
    expect(fetch.mock.calls.length).toBe(0);
  });

  it.each(["caller abort", "deadline"])("aborts the pending transport on %s", async (reason) => {
    const caller = new AbortController();
    let started!: () => void;
    const ready = new Promise<void>((resolve) => { started = resolve; });
    let transportSignal: AbortSignal | undefined;
    const fetch = vi.fn<typeof globalThis.fetch>((input, init) => {
      const signal = new Request(input, init).signal;
      transportSignal = signal;
      started();
      return new Promise<Response>((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(new Error(privateMarker)), { once: true });
      });
    });
    const timeoutMs = reason === "deadline" ? 40 : 1000;
    const result = provider(fetch, { timeoutMs }).generate(request, caller.signal).catch((error: unknown) => error);
    await ready;
    if (reason === "caller abort") caller.abort(privateMarker);
    expectSafeFault(await result, reason === "caller abort" ? "PROVIDER_ABORTED" : "PROVIDER_TIMEOUT");
    expect(transportSignal?.aborted).toBe(true);
    expect(fetch.mock.calls.length).toBe(1);
  });

  it("keeps the deadline active while reading a stalled response body", async () => {
    let reading = false;
    const fetch: typeof globalThis.fetch = async (input, init) => {
      const signal = new Request(input, init).signal;
      return new Response(new ReadableStream<Uint8Array>({
        start(controller) {
          signal.addEventListener("abort", () => controller.error(new Error(privateMarker)), { once: true });
        },
        pull() { reading = true; },
      }, { highWaterMark: 0 }));
    };
    const error = await provider(fetch, { timeoutMs: 40 }).generate(request).catch((reason: unknown) => reason);
    expectSafeFault(error, "PROVIDER_TIMEOUT");
    expect(reading).toBe(true);
  });
});
