import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import {
  CheckpointError, createJobService, FixtureSelectionError, IntakeError, JobServiceError, ProviderFault,
  LocalApiCreateJobSchema, LocalApiPacksSchema, LocalApiQuizAnswersSchema, LocalApiQuizGradeSchema, LocalApiTextbookSchema,
  listBundledPacks, selectFixtureVault,
} from "@study-builder/core";
import type { LocalJobService, Quiz } from "@study-builder/core";

export const DEFAULT_LOCAL_API_PORT = 4317;
const HOST = "127.0.0.1";
const WEB_ORIGIN = "http://localhost:5173";
const MAX_BODY_BYTES = 16 * 1024;
const roots = new URL("../../../", import.meta.url);
const jobRoot = fileURLToPath(new URL("out/local-api-jobs", roots));

type ApiService = Pick<LocalJobService, "createJob" | "getJob" | "getTextbook">;

class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, readonly retryable = false) {
    super(code);
  }
}

function reply(res: ServerResponse, status: number, value: unknown) {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(value) + "\n");
}

function handleError(req: IncomingMessage, res: ServerResponse, error: unknown) {
  if (res.destroyed || res.writableEnded) return;
  if (!req.complete) {
    res.setHeader("Connection", "close");
    req.resume();
  }
  const problem = publicError(error);
  reply(res, problem.status, { error: { code: problem.code, retryable: problem.retryable } });
}

function publicError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof FixtureSelectionError) return new ApiError(400, error.code);
  if (error instanceof JobServiceError) {
    switch (error.code) {
      case "NOT_FOUND": return new ApiError(404, error.code);
      case "NOT_READY": return new ApiError(409, error.code, true);
      case "INVALID_REQUEST": return new ApiError(400, error.code);
    }
  }
  if (error instanceof CheckpointError) {
    if (error.code === "OUTPUT_BUSY") return new ApiError(409, "OUTPUT_BUSY", true);
    if (error.code === "VAULT_OUTPUT_OVERLAP") return new ApiError(400, "VAULT_OUTPUT_OVERLAP");
  }
  if ((error instanceof ProviderFault || error instanceof IntakeError) && error.code === "PROFILE_CONSENT_REQUIRED") {
    return new ApiError(400, "PROFILE_CONSENT_REQUIRED");
  }
  if ((error instanceof ProviderFault || error instanceof IntakeError) && error.code === "INVALID_REQUEST") {
    return new ApiError(400, "INVALID_REQUEST");
  }
  return new ApiError(500, "INTERNAL_ERROR");
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  if (req.headers["content-type"]?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new ApiError(415, "JSON_REQUIRED");
  }
  if (Number(req.headers["content-length"]) > MAX_BODY_BYTES) throw new ApiError(413, "BODY_TOO_LARGE");
  let length = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > MAX_BODY_BYTES) throw new ApiError(413, "BODY_TOO_LARGE");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks, length)));
  } catch {
    throw new ApiError(400, "INVALID_JSON");
  }
}

// Treat the input as a selector, never open or resolve a user-supplied filesystem path.
function selectVault(path: string | undefined, consent: boolean | undefined) {
  if (path === undefined) return undefined;
  if (consent === false) throw new ApiError(400, "VAULT_CONSENT_REQUIRED");
  return selectFixtureVault(path);
}

async function gradeQuiz(req: IncomingMessage, quiz: Quiz) {
  const parsed = LocalApiQuizAnswersSchema.safeParse(await readJson(req));
  if (!parsed.success) throw new ApiError(400, "INVALID_ANSWERS");
  const submitted = parsed.data.answers;
  const selections = new Map(submitted.map(({ itemId, selectedIndex }) => [itemId, selectedIndex]));
  if (selections.size !== submitted.length || selections.size !== quiz.items.length) {
    throw new ApiError(400, "INVALID_ANSWERS");
  }
  const results = quiz.items.map(({ id, correctIndex, options, rationale }) => {
    const selectedIndex = selections.get(id);
    if (selectedIndex === undefined || options[selectedIndex] === undefined) throw new ApiError(400, "INVALID_ANSWERS");
    return { itemId: id, selectedIndex, correctIndex, correct: selectedIndex === correctIndex, rationale };
  });
  return LocalApiQuizGradeSchema.parse({
    quizId: quiz.chapterId,
    score: results.filter(({ correct }) => correct).length,
    total: results.length,
    results,
  });
}

const jobRoute = /^\/api\/jobs\/([a-z0-9-]{1,64})(?:(\/textbook)|\/quiz\/([a-z0-9-]{1,64})\/answers)?$/;
function routeFor(path: string) {
  if (path === "/api/health") return { method: "GET", target: "health" } as const;
  if (path === "/api/packs") return { method: "GET", target: "packs" } as const;
  if (path === "/api/jobs") return { method: "POST", target: "create" } as const;
  const match = jobRoute.exec(path);
  if (!match) throw new ApiError(404, "NOT_FOUND");
  const [, id, textbook, quizId] = match;
  if (quizId) return { method: "POST", target: "answers", id, quizId } as const;
  if (textbook) return { method: "GET", target: "textbook", id } as const;
  return { method: "GET", target: "status", id } as const;
}

async function dispatch(
  req: IncomingMessage, res: ServerResponse, port: number, service: ApiService, packs: ReturnType<typeof LocalApiPacksSchema.parse>,
) {
  res.setHeader("Vary", "Origin");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.headers.host !== `${HOST}:${port}` && req.headers.host !== `localhost:${port}`) {
    throw new ApiError(403, "FORBIDDEN_HOST");
  }
  const origin = req.headers.origin;
  if (origin === WEB_ORIGIN) res.setHeader("Access-Control-Allow-Origin", WEB_ORIGIN);
  else if (origin !== undefined) throw new ApiError(403, "FORBIDDEN_ORIGIN");

  const route = routeFor(req.url ?? "");
  if (req.method === "OPTIONS") {
    if (origin !== WEB_ORIGIN || req.headers["access-control-request-method"] !== route.method
        || ![undefined, "content-type"].includes(req.headers["access-control-request-headers"]?.toLowerCase().trim())) {
      throw new ApiError(403, "FORBIDDEN_PREFLIGHT");
    }
    res.writeHead(204, {
      "Access-Control-Allow-Methods": route.method,
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin, Access-Control-Request-Method, Access-Control-Request-Headers",
    });
    res.end();
    return;
  }
  if (req.method !== route.method) {
    res.setHeader("Allow", `${route.method}, OPTIONS`);
    throw new ApiError(405, "METHOD_NOT_ALLOWED");
  }

  switch (route.target) {
    case "health": return reply(res, 200, { status: "ok" });
    case "packs": return reply(res, 200, packs);
    case "create": {
      const parsed = LocalApiCreateJobSchema.safeParse(await readJson(req));
      if (!parsed.success) throw new ApiError(400, "INVALID_REQUEST");
      const { topic, level, vaultPath, consent, provider, model, shareProfile } = parsed.data;
      return reply(res, 202, await service.createJob({
        topic, level, provider, model, shareProfile, vault: selectVault(vaultPath, consent),
      }));
    }
    case "status": return reply(res, 200, await service.getJob(route.id));
    case "textbook": {
      const book = await service.getTextbook(route.id);
      return reply(res, 200, LocalApiTextbookSchema.parse({
        ...book,
        chapters: book.chapters.map(({ id, markdown }, i) => {
          const { title, mastery, sections } = book.manifest.chapters[i];
          return { id, markdown, title, mastery, sections };
        }),
        quizzes: book.quizzes.map((quiz) => ({
          ...quiz,
          id: quiz.chapterId,
          items: quiz.items.map(({ correctIndex: _correctIndex, rationale: _rationale, ...item }) => item),
        })),
      }));
    }
    case "answers": {
      const book = await service.getTextbook(route.id);
      const quiz = book.quizzes.find(({ chapterId }) => chapterId === route.quizId);
      if (!quiz) throw new ApiError(404, "QUIZ_NOT_FOUND");
      return reply(res, 200, await gradeQuiz(req, quiz));
    }
  }
}

export interface LocalApiOptions {
  port?: number;
  root?: string;
  service?: ApiService;
}

/** Bind IPv4 loopback only; the optional port 0 lets offline tests use an ephemeral port. */
export async function startLocalApi({ port = DEFAULT_LOCAL_API_PORT, root = jobRoot, service }: LocalApiOptions = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new ApiError(400, "INVALID_PORT");
  const catalog = await listBundledPacks();
  const packs = LocalApiPacksSchema.parse({ packs: catalog.map(({ id, topicAliases, concepts }) => ({ id, topics: topicAliases, concepts })) });
  const jobs = service ?? createJobService({ root });
  let boundPort = port;
  const server = createServer({
    requestTimeout: 10_000,
    headersTimeout: 5_000,
    connectionsCheckingInterval: 1000,
    maxHeaderSize: 8192,
  }, (req, res) => {
    void dispatch(req, res, boundPort, jobs, packs).catch((error: unknown) => handleError(req, res, error));
  });
  server.listen(port, HOST);
  await once(server, "listening");
  const address = server.address();
  if (address === null || typeof address === "string") {
    server.close();
    throw new ApiError(500, "LISTEN_FAILED");
  }
  boundPort = address.port;
  return { server, port: boundPort, baseUrl: `http://${HOST}:${boundPort}` };
}
