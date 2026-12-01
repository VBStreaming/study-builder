import { once } from "node:events";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { get } from "node:http";
import { mkdtemp, readFile, readdir, readlink, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  CreatedJobSchema, createJobService, createMockProvider, fixtureSelector, fixtureVaultPath, GenerationJobSchema,
  LocalApiErrorSchema, LocalApiHealthSchema, LocalApiPacksSchema, LocalApiQuizGradeSchema, LocalApiTextbookSchema,
} from "@study-builder/core";
import type { LocalJobService } from "@study-builder/core";
import { startLocalApi } from "../packages/cli/src/local-api.js";

const browserOrigin = "http://localhost:5173";
const absentJobId = "11111111-1111-4111-8111-111111111111";
let root: string;
let api: Awaited<ReturnType<typeof startLocalApi>> | undefined;

beforeEach(async () => {
  root = await mkdtemp(join(await realpath(tmpdir()), "study-local-api-"));
});

afterEach(async () => {
  if (api) {
    const closed = once(api.server, "close");
    api.server.close();
    api.server.closeAllConnections();
    await closed;
    api = undefined;
  }
  await rm(root, { recursive: true, force: true });
});

async function start(service?: LocalJobService) {
  api = await startLocalApi({ root, port: 0, service });
  expect(api.server.address()).toMatchObject({ address: "127.0.0.1", family: "IPv4", port: api.port });
  return api.baseUrl;
}

function post(url: string, body: unknown) {
  return fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json", Origin: browserOrigin }, body: JSON.stringify(body),
  });
}

async function assertError(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(LocalApiErrorSchema.parse(await response.json()).error.code).toBe(code);
}

async function getJob(url: string) {
  const response = await fetch(url);
  expect(response.status).toBe(200);
  return GenerationJobSchema.parse(await response.json());
}

async function waitTerminal(url: string) {
  const deadline = Date.now() + 5_000;
  do {
    const job = await getJob(url);
    if (job.status === "done" || job.status === "failed") return job;
    await delay(10);
  } while (Date.now() < deadline);
  throw new Error("Local job did not reach a terminal state");
}

async function fixtureDigest(dir: string) {
  const hash = createHash("sha256");
  for (const entry of (await readdir(dir, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
    hash.update(entry.name).update("\0");
    const path = join(dir, entry.name);
    if (entry.isDirectory()) hash.update("directory").update(await fixtureDigest(path));
    else if (entry.isSymbolicLink()) hash.update("symlink").update(await readlink(path));
    else if (entry.isFile()) hash.update("file").update(await readFile(path));
  }
  return hash.digest("hex");
}

function latch() {
  let resolve!: () => void;
  const promise = new Promise<void>((finish) => { resolve = finish; });
  return { promise, resolve };
}

describe("local HTTP API", () => {
  it("opens the local API from the built serve command", async () => {
    const bin = fileURLToPath(new URL("../packages/cli/bin/study-builder.js", import.meta.url));
    const child = spawn(process.execPath, [bin, "serve", "--port", "0"], {
      env: {}, stdio: ["ignore", "pipe", "pipe"],
    });
    const exited = once(child, "exit");
    try {
      const [line] = await once(child.stdout, "data", { signal: AbortSignal.timeout(4000) });
      const base = /http:\/\/127\.0\.0\.1:\d+/.exec(String(line))?.[0];
      expect(base).toBeDefined();
      const response = await fetch(base + "/api/health");
      expect(response.status).toBe(200);
      expect(LocalApiHealthSchema.parse(await response.json())).toEqual({ status: "ok" });
    } finally {
      child.kill();
      await exited;
    }
  });

  it("serves health and the reviewed concept catalog; limits browser CORS", async () => {
    const base = await start();
    const health = await fetch(base + "/api/health", { headers: { Origin: browserOrigin } });
    expect(health.status).toBe(200);
    expect(LocalApiHealthSchema.parse(await health.json())).toEqual({ status: "ok" });
    expect(health.headers.get("access-control-allow-origin")).toBe(browserOrigin);
    expect(health.headers.get("cache-control")).toBe("no-store");
    const packs = await fetch(base + "/api/packs");
    expect(packs.status).toBe(200);
    const pack = LocalApiPacksSchema.parse(await packs.json()).packs[0];
    expect(pack).toMatchObject({ id: "msa", topics: expect.arrayContaining(["MSA"]) });
    expect(pack.concepts.map(({ id }) => id)).toContain("rest");
    const preflight = await fetch(base + "/api/jobs", {
      method: "OPTIONS", headers: {
        Origin: browserOrigin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
      },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe(browserOrigin);
    expect(preflight.headers.get("access-control-allow-methods")).toBe("POST");
    const cross = await fetch(base + "/api/health", { headers: { Origin: "http://example.invalid" } });
    expect(cross.headers.get("access-control-allow-origin")).toBeNull();
    await assertError(cross, 403, "FORBIDDEN_ORIGIN");
    // Fetch constructs Host from the URL; exercise the explicit header check with node:http.
    const request = get(base + "/api/health", { headers: { Host: "example.invalid" } });
    const [hostReply] = await once(request, "response");
    let body = "";
    for await (const chunk of hostReply.setEncoding("utf8")) body += chunk;
    await assertError(new Response(body, { status: hostReply.statusCode }), 403, "FORBIDDEN_HOST");
  });

  it("queues, persists and polls real mock jobs; returns no partial book and grades a completed quiz", async () => {
    const mock = createMockProvider();
    const entered = latch();
    const release = latch();
    let latched = false;
    const base = await start(createJobService({ root, provider: {
      async generate(request, signal) {
        if (!latched) {
          latched = true;
          entered.resolve();
          await release.promise;
        }
        return mock.generate(request, signal);
      },
    } }));
    const digest = await fixtureDigest(fixtureVaultPath);
    const jobs = base + "/api/jobs";
    const posted = await post(jobs, { topic: "msa", vaultPath: fixtureSelector, consent: true, level: "beginner" });
    expect(posted.status).toBe(202);
    const { id } = CreatedJobSchema.parse(await posted.json());
    const first = jobs + "/" + id;
    const second = jobs + "/" + CreatedJobSchema.parse(await (await post(jobs, { topic: "msa" })).json()).id;
    try {
      await Promise.race([entered.promise, delay(3_000, undefined, { ref: false }).then(() => { throw new Error("provider hook not reached"); })]);
      expect(await getJob(first)).toMatchObject({ status: "running", stage: "curriculum" });
      expect(await getJob(second)).toMatchObject({ status: "queued", progress: 0 });
      await assertError(await fetch(first + "/textbook"), 409, "NOT_READY");
      await assertError(await post(first + "/quiz/chapter-1/answers", { answers: [] }), 409, "NOT_READY");
    } finally {
      release.resolve();
      const settled = await Promise.all([waitTerminal(first), waitTerminal(second)]);
      expect(settled.map(({ status }) => status)).toEqual(["done", "done"]);
    }
    expect(await getJob(first)).toMatchObject({ status: "done", progress: 1 });
    const open = await fetch(first + "/textbook");
    expect(open.status).toBe(200);
    const book = LocalApiTextbookSchema.parse(await open.json());
    expect(book.manifest.chapters).toHaveLength(2);
    expect(book.chapters.map(({ id }) => id)).toEqual(book.manifest.chapters.map(({ id }) => id));
    for (const [i, chapter] of book.chapters.entries()) {
      const { title, mastery, sections } = book.manifest.chapters[i];
      expect(chapter).toMatchObject({ title, mastery, sections });
    }
    expect(book.chapters.every(({ markdown }) => markdown.startsWith("# "))).toBe(true);
    expect(book.quizzes).toHaveLength(2);
    expect(book.exercises).toHaveLength(2);
    expect(JSON.stringify(book.exercises)).not.toMatch(/"hiddenCases"|"cases"/);
    expect(book.manifest.chapters.some(({ sections }) => sections.some(({ mastery }) => mastery.evidence.length > 0))).toBe(true);
    expect(JSON.stringify(book)).not.toContain("excerpt");
    expect(await fixtureDigest(fixtureVaultPath)).toBe(digest);

    const noVault = LocalApiTextbookSchema.parse(await (await fetch(second + "/textbook")).json());
    for (const chapter of noVault.manifest.chapters) {
      for (const { mastery } of [chapter, ...chapter.sections]) {
        expect(mastery).toEqual({ level: "unknown", confidence: 0, evidence: [] });
      }
    }
    const quiz = book.quizzes[0];
    expect(quiz.items.every((item) => !("correctIndex" in item) && !("rationale" in item))).toBe(true);
    const answersUrl = `${first}/quiz/${quiz.id}/answers`;
    const answers = quiz.items.map(({ id }) => ({ itemId: id, selectedIndex: 0 }));
    const response = await post(answersUrl, { answers });
    expect(response.status).toBe(200);
    const grade = LocalApiQuizGradeSchema.parse(await response.json());
    expect(grade.quizId).toBe(quiz.id);
    expect(grade.total).toBe(answers.length);
    expect(grade.score).toBe(grade.results.filter(({ correct }) => correct).length);
    expect(grade.results.every(({ correct, correctIndex }) => correct === (correctIndex === 0))).toBe(true);
    await assertError(await post(answersUrl, { answers: answers.map(() => answers[0]) }), 400, "INVALID_ANSWERS");
    await assertError(await post(answersUrl, { answers: answers.map((item, i) => i === 0 ? { ...item, itemId: "foreign" } : item) }),
      400, "INVALID_ANSWERS");
    await assertError(await post(answersUrl, { answers: answers.map((item) => ({ ...item, selectedIndex: 4 })) }),
      400, "INVALID_ANSWERS");
    await assertError(await post(`${first}/quiz/absent/answers`, { answers }), 404, "QUIZ_NOT_FOUND");
  });

  it("returns a sanitized worker failure and never opens its textbook", async () => {
    const base = await start();
    const response = await post(base + "/api/jobs", { topic: "unreviewed-topic" });
    expect(response.status).toBe(202);
    const jobUrl = base + "/api/jobs/" + CreatedJobSchema.parse(await response.json()).id;
    expect(await waitTerminal(jobUrl)).toMatchObject({ status: "failed", error: { code: "SOURCE_PACK_REQUIRED" } });
    await assertError(await fetch(jobUrl + "/textbook"), 409, "NOT_READY");
  });

  it("refuses unknown jobs, methods, routes, invalid JSON, oversize body, path selection and unsupported fields", async () => {
    const base = await start();
    const jobs = base + "/api/jobs";
    await assertError(await fetch(jobs + "/" + absentJobId), 404, "NOT_FOUND");
    await assertError(await fetch(jobs + "/" + absentJobId + "/textbook"), 404, "NOT_FOUND");
    await assertError(await fetch(base + "/api/missing"), 404, "NOT_FOUND");
    await assertError(await fetch(jobs), 405, "METHOD_NOT_ALLOWED");
    await assertError(await fetch(jobs, { method: "POST", body: "{}" }), 415, "JSON_REQUIRED");
    await assertError(await fetch(jobs, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" }),
      400, "INVALID_JSON");
    await assertError(await post(jobs, { topic: "a".repeat(16 * 1024) }), 413, "BODY_TOO_LARGE");
    await assertError(await post(jobs, { topic: "msa", sources: "any.json" }), 400, "INVALID_REQUEST");
    await assertError(await post(jobs, { topic: "msa", vaultPath: root }), 400, "VAULT_NOT_ALLOWED");
    await assertError(await post(jobs, { topic: "msa", vaultPath: fixtureSelector, consent: false }),
      400, "VAULT_CONSENT_REQUIRED");
    await assertError(await post(jobs, {
      topic: "msa", vaultPath: fixtureSelector, consent: true, provider: "http", model: "fixture-model",
    }), 400, "PROFILE_CONSENT_REQUIRED");
    await assertError(await post(jobs, { topic: "msa", provider: "http" }), 400, "INVALID_REQUEST");
    expect(await readdir(root)).toEqual([]);
  });
});
