import { z } from "zod";
import { MAX_STAGE_RESPONSE_BYTES } from "./policy.js";
import { ProviderFault } from "./port.js";
import type { Provider } from "./port.js";
import { privacyOptionsSchema, withPrivacyGate } from "./privacy.js";
import type { PrivacyOptions } from "./privacy.js";
import { serializeProviderRequest } from "./serialize.js";

export interface HttpProviderOptions extends PrivacyOptions {
  readonly fetch: typeof fetch;
  readonly baseUrl: string;
  readonly model: string;
  readonly apiKey?: string;
  readonly timeoutMs?: number;
  readonly maxBytes?: number;
}

const optionsSchema = z.strictObject({
  ...privacyOptionsSchema.shape,
  fetch: z.custom<typeof fetch>((value) => typeof value === "function"),
  baseUrl: z.string(),
  model: z.string().refine((value) => value.trim().length > 0),
  apiKey: z.string().regex(/^[\x21-\x7e]+$/u).optional(),
  timeoutMs: z.int().min(1).max(2 ** 31 - 1).default(60_000),
  maxBytes: z.int().min(1).default(MAX_STAGE_RESPONSE_BYTES),
});

const choiceSchema = z.object({
  finish_reason: z.literal("stop").optional(),
  message: z.object({ content: z.string(), refusal: z.null().optional() }),
});

function completionEndpoint(baseUrl: string): string {
  // Check the original authority before URL canonicalizes alternate IPv4 spellings.
  const authority = /^https?:\/\/([^/]+)/iu.exec(baseUrl)?.[1];
  if (!authority || authority.includes("@") || /[?#\\\s\x00-\x1f\x7f]/u.test(baseUrl)) {
    throw new ProviderFault("INVALID_PROVIDER_INPUT");
  }
  try {
    const url = new URL(baseUrl);
    if (url.port === "0"
        || (url.protocol === "http:" && !/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/iu.test(authority))) {
      throw new ProviderFault("INVALID_PROVIDER_INPUT");
    }
    url.pathname = url.pathname.replace(/\/+$/u, "") + "/chat/completions";
    return url.href;
  } catch {
    throw new ProviderFault("INVALID_PROVIDER_INPUT");
  }
}

export function readHttpProviderEnv(env: Readonly<Record<string, string | undefined>>) {
  return { baseUrl: env.STUDY_BUILDER_BASE_URL, apiKey: env.STUDY_BUILDER_API_KEY };
}

async function readCompletion(response: Response, maxBytes: number, signal: AbortSignal, deadline: number) {
  const length = response.headers.get("content-length");
  if (!response.body || (length !== null && (!/^\d+$/u.test(length) || Number(length) > maxBytes))) {
    void response.body?.cancel().catch(() => {});
    throw new ProviderFault("PROVIDER_TRANSPORT");
  }

  const reader = response.body.getReader();
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener("abort", cancel, { once: true });
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let size = 0;
    let json = "";
    for (;;) {
      if (signal.aborted || performance.now() >= deadline) throw new ProviderFault("PROVIDER_TRANSPORT");
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) throw new ProviderFault("PROVIDER_TRANSPORT");
      json += decoder.decode(value, { stream: true });
    }
    const envelope = JSON.parse(json + decoder.decode());
    if (!Array.isArray(envelope?.choices)) throw new ProviderFault("PROVIDER_TRANSPORT");
    return choiceSchema.parse(envelope.choices[0]).message.content;
  } catch {
    cancel();
    throw new ProviderFault("PROVIDER_TRANSPORT");
  } finally {
    signal.removeEventListener("abort", cancel);
    reader.releaseLock();
  }
}

export function createHttpProvider(options: HttpProviderOptions): Provider {
  const parsed = optionsSchema.safeParse(options);
  if (!parsed.success) throw new ProviderFault("INVALID_PROVIDER_INPUT");
  const { fetch: send, baseUrl, model, apiKey, timeoutMs, maxBytes } = parsed.data;
  const endpoint = completionEndpoint(baseUrl);

  return withPrivacyGate({
    async generate(request, signal) {
      if (signal?.aborted) throw new ProviderFault("PROVIDER_ABORTED");
      const deadline = performance.now() + timeoutMs;
      const content = serializeProviderRequest(request);
      const body = JSON.stringify({ model, messages: [{ role: "user", content }] });
      const controller = new AbortController();
      let abort!: () => void;
      const interrupted = new Promise<never>((_, reject) => {
        abort = () => {
          controller.abort();
          reject(new ProviderFault("PROVIDER_TRANSPORT"));
        };
      });
      signal?.addEventListener("abort", abort, { once: true });
      const timer = setTimeout(abort, Math.ceil(deadline - performance.now()));

      function checkCancellation() {
        if (signal?.aborted) throw new ProviderFault("PROVIDER_ABORTED");
        if (controller.signal.aborted || performance.now() >= deadline) throw new ProviderFault("PROVIDER_TIMEOUT");
      }

      async function complete() {
        let response: Response;
        try {
          response = await send(endpoint, {
            method: "POST",
            redirect: "error",
            headers: {
              "Content-Type": "application/json",
              ...(apiKey && { Authorization: `Bearer ${apiKey}` }),
            },
            body,
            signal: controller.signal,
          });
        } catch {
          throw new ProviderFault("PROVIDER_TRANSPORT");
        }
        if (controller.signal.aborted || response.redirected || !response.ok) {
          void response.body?.cancel().catch(() => {});
          if (!response.redirected && (response.status === 401 || response.status === 403)) {
            throw new ProviderFault("PROVIDER_AUTH");
          }
          throw new ProviderFault("PROVIDER_TRANSPORT");
        }
        return readCompletion(response, maxBytes, controller.signal, deadline);
      }

      try {
        checkCancellation();
        const result = await Promise.race([complete(), interrupted]);
        checkCancellation();
        return result;
      } catch (error) {
        checkCancellation();
        throw new ProviderFault(error instanceof ProviderFault && error.code === "PROVIDER_AUTH"
          ? "PROVIDER_AUTH" : "PROVIDER_TRANSPORT");
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
      }
    },
  }, parsed.data);
}
