import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";
import {
  CheckpointError, createJobService, FixtureSelectionError, IntakeError, JobServiceError, ProviderFault, SourcePackError,
  LocalApiCreateJobSchema, LocalApiExerciseRunSchema, LocalApiPacksSchema, LocalApiStepReadSchema, LocalApiTextbookSchema,
  listBundledPacks, publicErrorMessage, publicQuizItems, selectFixtureVault,
} from "@study-builder/core";
import type { ConfiguredJobProvider, LocalJobService } from "@study-builder/core";

export const DEFAULT_LOCAL_API_PORT = 4317;
const HOST = "127.0.0.1";
const WEB_ORIGINS = new Set(["http://localhost:5173", "http://127.0.0.1:5173"]);
const MAX_BODY_BYTES = 16 * 1024;
const roots = new URL("../../../", import.meta.url);
const jobRoot = fileURLToPath(new URL("out/local-api-jobs", roots));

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
  const { code, retryable } = problem;
  reply(res, problem.status, { error: { code, retryable, message: publicErrorMessage(code) } });
}

function publicError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof FixtureSelectionError || error instanceof SourcePackError) return new ApiError(400, error.code);
  if (error instanceof JobServiceError) {
    switch (error.code) {
      case "EXERCISE_NOT_FOUND":
      case "QUIZ_NOT_FOUND":
      case "NOT_FOUND": return new ApiError(404, error.code);
      case "NOT_READY": return new ApiError(409, error.code, true);
      case "NOT_RETRYABLE": return new ApiError(409, error.code);
      case "INVALID_ANSWERS":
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

async function readJson(req: IncomingMessage, optional = false): Promise<unknown> {
  const json = req.headers["content-type"]?.split(";")[0].trim().toLowerCase() === "application/json";
  if (!optional && !json) {
    throw new ApiError(415, "JSON_REQUIRED");
  }
  if (Number(req.headers["content-length"]) > MAX_BODY_BYTES) throw new ApiError(413, "BODY_TOO_LARGE");
  let length = 0;
  const chunks: Buffer[] = [];
  for await (const chunk of req.iterator({ destroyOnReturn: false })) {
    if (!json) throw new ApiError(415, "JSON_REQUIRED");
    length += chunk.length;
    if (length > MAX_BODY_BYTES) throw new ApiError(413, "BODY_TOO_LARGE");
    chunks.push(chunk);
  }
  if (!length && optional) return undefined;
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

const idSegment = "([a-z0-9-]{1,64})";
function jobPath(suffix = "") {
  return new RegExp(`^/api/jobs/${idSegment}${suffix}$`);
}
const routes = [
  { path: /^\/api\/health$/, GET: "health" },
  { path: /^\/api\/packs$/, GET: "packs" },
  { path: /^\/api\/jobs$/, GET: "list", POST: "create" },
  { path: jobPath(), GET: "status" },
  { path: jobPath("/retry"), POST: "retry" },
  { path: jobPath("/outline"), GET: "outline" },
  { path: jobPath("/outline/approve"), POST: "approve" },
  { path: jobPath("/publish/approve"), POST: "approvePublish" },
  { path: jobPath("/textbook"), GET: "textbook" },
  { path: jobPath("/draft"), GET: "draft" },
  { path: jobPath("/lesson"), GET: "lesson" },
  { path: jobPath("/progress"), GET: "progress" },
  { path: jobPath("/steps/([a-z0-9-]{1,64}(?:/|%2[fF])[a-z]{1,8})/read"), POST: "stepRead" },
  { path: jobPath("/quiz-attempts"), GET: "attempts" },
  { path: jobPath(`/quiz/${idSegment}/answers`), POST: "answers" },
  { path: jobPath(`/exercises/${idSegment}/run`), POST: "run" },
  { path: jobPath(`/exercises/${idSegment}/submit`), POST: "submit" },
] as const;

function routeFor(path: string, method: string | string[] | undefined) {
  for (const route of routes) {
    const match = route.path.exec(path);
    if (!match) continue;
    const get = "GET" in route ? route.GET : undefined;
    const post = "POST" in route ? route.POST : undefined;
    return {
      target: method === "GET" ? get : method === "POST" ? post : undefined,
      allow: [get && "GET", post && "POST", "OPTIONS"].filter(Boolean).join(", "),
      id: match[1], resourceId: match[2],
    };
  }
  throw new ApiError(404, "NOT_FOUND");
}

async function dispatch(
  req: IncomingMessage, res: ServerResponse, port: number, service: LocalJobService, packs: ReturnType<typeof LocalApiPacksSchema.parse>,
) {
  res.setHeader("Vary", "Origin");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.headers.host !== `${HOST}:${port}` && req.headers.host !== `localhost:${port}`) {
    throw new ApiError(403, "FORBIDDEN_HOST");
  }
  const origin = req.headers.origin;
  if (origin !== undefined) {
    if (!WEB_ORIGINS.has(origin)) throw new ApiError(403, "FORBIDDEN_ORIGIN");
    res.setHeader("Access-Control-Allow-Origin", origin);
  }

  const preflight = req.method === "OPTIONS";
  const method = preflight ? req.headers["access-control-request-method"] : req.method;
  const route = routeFor(req.url ?? "", method);
  if (preflight) {
    if (!origin || typeof method !== "string" || !route.target
        || ![undefined, "content-type"].includes(req.headers["access-control-request-headers"]?.toLowerCase().trim())) {
      throw new ApiError(403, "FORBIDDEN_PREFLIGHT");
    }
    res.writeHead(204, {
      "Access-Control-Allow-Methods": method,
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin, Access-Control-Request-Method, Access-Control-Request-Headers",
    });
    res.end();
    return;
  }
  if (!route.target) {
    res.setHeader("Allow", route.allow);
    throw new ApiError(405, "METHOD_NOT_ALLOWED");
  }

  switch (route.target) {
    case "health": return reply(res, 200, { status: "ok" });
    case "packs": return reply(res, 200, packs);
    case "create": {
      const parsed = LocalApiCreateJobSchema.safeParse(await readJson(req));
      if (!parsed.success) throw new ApiError(400, "INVALID_REQUEST");
      const { vaultPath, consent, ...request } = parsed.data;
      return reply(res, 202, await service.createJob({
        ...request, vault: selectVault(vaultPath, consent),
      }));
    }
    case "list": return reply(res, 200, await service.listJobs());
    case "retry":
      await readJson(req, true);
      return reply(res, 202, await service.retryJob(route.id));
    case "outline": return reply(res, 200, await service.getOutline(route.id));
    case "approve":
      await readJson(req, true);
      return reply(res, 200, await service.approveOutline(route.id));
    case "approvePublish":
      await readJson(req, true);
      return reply(res, 200, await service.approvePublish(route.id));
    case "attempts": return reply(res, 200, await service.getQuizAttempts(route.id));
    case "progress": return reply(res, 200, await service.getProgress(route.id));
    case "stepRead": {
      const body = await readJson(req, true);
      if (body !== undefined && (body === null || typeof body !== "object" || Array.isArray(body) || Object.keys(body).length)) {
        throw new ApiError(400, "INVALID_REQUEST");
      }
      return reply(res, 200, LocalApiStepReadSchema.parse(await service.markStepRead(route.id, decodeURIComponent(route.resourceId))));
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
          items: publicQuizItems(quiz),
        })),
      }));
    }
    case "lesson": return reply(res, 200, await service.getLesson(route.id));
    case "draft": return reply(res, 200, await service.getDraft(route.id));
    case "answers": return reply(res, 200, await service.submitQuizAnswers(route.id, route.resourceId, await readJson(req)));
    case "run":
    case "submit": {
      const response = await service.submitExercise(route.id, route.resourceId, route.target, await readJson(req, true));
      return reply(res, 200, LocalApiExerciseRunSchema.parse(response));
    }
  }
}

export interface LocalApiOptions {
  port?: number;
  root?: string;
  service?: LocalJobService;
  liveProvider?: ConfiguredJobProvider;
}

/** Bind IPv4 loopback only; the optional port 0 lets offline tests use an ephemeral port. */
export async function startLocalApi({ port = DEFAULT_LOCAL_API_PORT, root = jobRoot, service, liveProvider }: LocalApiOptions = {}) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new ApiError(400, "INVALID_PORT");
  const catalog = await listBundledPacks();
  const packs = LocalApiPacksSchema.parse({ packs: catalog.map(({ id, topicAliases, concepts }) => ({ id, topics: topicAliases, concepts })) });
  const jobs = service ?? createJobService({ root, liveProvider });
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
