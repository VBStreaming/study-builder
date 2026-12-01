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
  LocalApiErrorSchema, LocalApiExerciseRunSchema, LocalApiHealthSchema, LocalApiJobsSchema, LocalApiLessonSchema,
  LocalApiOutlineSchema, LocalApiPacksSchema, LocalApiProgressSchema, LocalApiQuizGradeSchema, LocalApiTextbookSchema,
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

async function stop() {
  if (api) {
    const closed = once(api.server, "close");
    api.server.close();
    api.server.closeAllConnections();
    await closed;
    api = undefined;
  }
}

afterEach(async () => {
  await stop();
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

// Start a fresh Node process so restart checks cannot rely on module-level state.
async function withApiProcess(args: string[], check: (base: string) => Promise<void>) {
  const child = spawn(process.execPath, args, { env: {}, stdio: ["ignore", "pipe", "pipe"] });
  const exited = once(child, "exit");
  try {
    const [line] = await once(child.stdout, "data", { signal: AbortSignal.timeout(4000) });
    const base = /http:\/\/127\.0\.0\.1:\d+/.exec(String(line))?.[0];
    if (!base) throw new Error("Missing loopback address");
    await check(base);
  } finally {
    child.kill();
    await exited;
  }
}

describe("local HTTP API", () => {
  it("opens the local API from the built serve command", async () => {
    const bin = fileURLToPath(new URL("../packages/cli/bin/study-builder.js", import.meta.url));
    await withApiProcess([bin, "serve", "--port", "0"], async (base) => {
      const response = await fetch(base + "/api/health");
      expect(response.status).toBe(200);
      expect(LocalApiHealthSchema.parse(await response.json())).toEqual({ status: "ok" });
    });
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

  it.each([browserOrigin, "http://127.0.0.1:5173"])("reflects %s on requests and preflights", async (origin) => {
    const jobs = await start() + "/api/jobs";
    const list = await fetch(jobs, { headers: { Origin: origin } });
    expect(list.status).toBe(200);
    expect(list.headers.get("access-control-allow-origin")).toBe(origin);
    expect(LocalApiJobsSchema.parse(await list.json())).toEqual({ jobs: [] });
    for (const method of ["GET", "POST"]) {
      const preflight = await fetch(jobs, {
        method: "OPTIONS", headers: {
          Origin: origin, "Access-Control-Request-Method": method, "Access-Control-Request-Headers": "content-type",
        },
      });
      expect(preflight.status).toBe(204);
      expect(preflight.headers.get("access-control-allow-origin")).toBe(origin);
      expect(preflight.headers.get("access-control-allow-methods")).toBe(method);
    }
    await assertError(await fetch(jobs, {
      method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "DELETE" },
    }), 403, "FORBIDDEN_PREFLIGHT");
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
    const secondJob = CreatedJobSchema.parse(await (await post(jobs, { topic: "msa" })).json());
    const second = jobs + "/" + secondJob.id;
    try {
      await Promise.race([entered.promise, delay(3_000, undefined, { ref: false }).then(() => { throw new Error("provider hook not reached"); })]);
      expect(await getJob(first)).toMatchObject({ status: "running", stage: "curriculum" });
      expect(await getJob(second)).toMatchObject({ status: "queued", progress: 0 });
      for (const resource of ["textbook", "lesson", "outline", "progress"]) {
        await assertError(await fetch(first + "/" + resource), 409, "NOT_READY");
      }
      await assertError(await fetch(first + "/outline/approve", { method: "POST" }), 409, "NOT_READY");
      await assertError(await fetch(second + "/retry", { method: "POST" }), 409, "NOT_RETRYABLE");
      const listing = LocalApiJobsSchema.parse(await (await fetch(jobs)).json()).jobs;
      expect(listing.map(({ id, status, topic }) => ({ id, status, topic }))).toEqual([
        { id: secondJob.id, status: "queued", topic: "msa" },
        { id, status: "running", topic: "msa" },
      ]);
      expect(Date.parse(listing[0].createdAt)).toBeGreaterThanOrEqual(Date.parse(listing[1].createdAt));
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

  it("approves an available outline and resumes a failed job in place after reopening the server", async () => {
    const mock = createMockProvider();
    const drafting = latch();
    const release = latch();
    let outlines = 0;
    let failDraft = true;
    const provider: typeof mock = { async generate(request, signal) {
      if (request.stage === "outline") outlines++;
      if (request.stage === "draft" && failDraft) {
        drafting.resolve();
        await release.promise;
        throw new Error("synthetic draft failure");
      }
      return mock.generate(request, signal);
    } };
    const jobs = await start(createJobService({ root, provider })) + "/api/jobs";
    // Exercise the live-provider request fields with an injected offline provider.
    const { id } = CreatedJobSchema.parse(await (await post(jobs, {
      topic: "msa", provider: "http", model: "fixture-model", vaultPath: fixtureSelector, consent: true, shareProfile: true,
    })).json());
    let job = jobs + "/" + id;
    try {
      await Promise.race([drafting.promise, delay(3_000, undefined, { ref: false }).then(() => { throw new Error("draft hook not reached"); })]);
      const outline = LocalApiOutlineSchema.parse(await (await fetch(job + "/outline")).json());
      expect(outline.approved).toBe(false);
      const chapter = outline.curriculum.chapters[0];
      expect(outline.curriculum.modules[0].chapterIds).toContain(chapter.id);
      expect(chapter.title).toBeTruthy();
      expect(outline.curriculum.chapters.flatMap(({ sections }) => sections).some(({ mastery }) => mastery.evidence.length)).toBe(true);
      for (let i = 0; i < 2; i++) {
        const approval = await fetch(job + "/outline/approve", { method: "POST" });
        expect(approval.status).toBe(200);
        expect(LocalApiOutlineSchema.parse(await approval.json())).toEqual({ ...outline, approved: true });
      }
    } finally {
      release.resolve();
      expect(await waitTerminal(job)).toMatchObject({ status: "failed", stage: "drafts" });
    }
    const [before] = LocalApiJobsSchema.parse(await (await fetch(jobs)).json()).jobs;
    expect(before).toMatchObject({ id, status: "failed", topic: "msa" });
    await stop();
    failDraft = false;
    const reopened = await start(createJobService({ root, provider })) + "/api/jobs";
    job = reopened + "/" + id;
    const retry = await fetch(job + "/retry", { method: "POST" });
    expect(retry.status).toBe(202);
    expect(CreatedJobSchema.parse(await retry.json())).toEqual({ id, status: "queued" });
    expect(await waitTerminal(job)).toMatchObject({ id, status: "done" });
    expect(outlines).toBe(1);
    expect(LocalApiOutlineSchema.parse(await (await fetch(job + "/outline")).json()).approved).toBe(true);
    expect(LocalApiJobsSchema.parse(await (await fetch(reopened)).json()).jobs).toEqual([{ ...before, status: "done" }]);
    await assertError(await fetch(job + "/retry", { method: "POST" }), 409, "NOT_RETRYABLE");
  });

  it("serves a complete ordered lesson with public quiz items and an inert exercise runner", async () => {
    const jobs = await start() + "/api/jobs";
    const { id } = CreatedJobSchema.parse(await (await post(jobs, { topic: "msa" })).json());
    const job = jobs + "/" + id;
    expect(await waitTerminal(job)).toMatchObject({ status: "done" });
    const response = await fetch(job + "/lesson");
    expect(response.status).toBe(200);
    const lesson = LocalApiLessonSchema.parse(await response.json());
    const book = LocalApiTextbookSchema.parse(await (await fetch(job + "/textbook")).json());
    expect(lesson.chapters.map(({ id }) => id)).toEqual(book.chapters.map(({ id }) => id));
    for (const [i, { id, title, steps }] of lesson.chapters.entries()) {
      const { markdown, title: chapterTitle } = book.chapters[i];
      const quiz = book.quizzes[i];
      const exercise = book.exercises[i];
      expect(title).toBe(chapterTitle);
      expect(steps).toEqual([
        { type: "content", id: id + "/content", markdown },
        { type: "quiz", id: id + "/quiz", quizId: quiz.id, items: quiz.items },
        { type: "exercise", id: id + "/exercise", exerciseId: exercise.id, spec: exercise },
      ]);
    }
    expect(JSON.stringify(lesson)).not.toMatch(/"correctIndex"|"rationale"|"hiddenSet"|"cases"/);
    const exercise = lesson.chapters[0].steps[2];
    const run = await post(`${job}/exercises/${exercise.exerciseId}/run`, { code: "throw new Error('learner code')" });
    expect(run.status).toBe(200);
    expect(LocalApiExerciseRunSchema.parse(await run.json())).toEqual({ status: "not_implemented" });
    await assertError(await post(job + "/exercises/absent/run", {}), 404, "EXERCISE_NOT_FOUND");
  });

  it("returns book mastery, accumulates quiz evidence and reopens progress from disk", async () => {
    const jobs = await start() + "/api/jobs";
    const { id } = CreatedJobSchema.parse(await (await post(jobs, { topic: "msa", vaultPath: fixtureSelector })).json());
    const job = jobs + "/" + id;
    expect(await waitTerminal(job)).toMatchObject({ status: "done" });
    const book = LocalApiTextbookSchema.parse(await (await fetch(job + "/textbook")).json());
    const progress = LocalApiProgressSchema.parse(await (await fetch(job + "/progress")).json());
    for (const { sections } of book.chapters) {
      for (const { conceptId, mastery } of sections) {
        expect(progress.mastery.find((item) => item.conceptId === conceptId)).toEqual({
          conceptId, baseline: mastery, level: mastery.level, correct: 0, answered: 0,
        });
      }
    }

    const quiz = book.quizzes[0];
    const answers = quiz.items.map(({ id }) => ({ itemId: id, selectedIndex: 0 }));
    const url = `${job}/quiz/${quiz.id}/answers`;
    const first = LocalApiQuizGradeSchema.parse(await (await post(url, { answers })).json());
    // Flip the outcome of each answer so every assessed concept has exactly half correct.
    const opposite = first.results.map(({ itemId, correctIndex, correct }, i) => ({
      itemId, selectedIndex: correct ? (correctIndex + 1) % quiz.items[i].options.length : correctIndex,
    }));
    const second = LocalApiQuizGradeSchema.parse(await (await post(url, { answers: opposite })).json());
    for (const baseline of progress.mastery) {
      const count = quiz.items.filter(({ conceptIds }) => conceptIds.includes(baseline.conceptId)).length;
      const current = second.mastery.find(({ conceptId }) => conceptId === baseline.conceptId);
      expect(current).toEqual(count ? { ...baseline, answered: count * 2, correct: count, level: "partial" } : baseline);
    }
    await stop();
    const boot = `import { startLocalApi } from "./packages/cli/dist/local-api.js";
      console.log((await startLocalApi({ root: process.argv[1], port: 0 })).baseUrl);`;
    await withApiProcess(["--input-type=module", "-e", boot, root], async (base) => {
      const saved = await fetch(`${base}/api/jobs/${id}/progress`);
      expect(saved.status).toBe(200);
      expect(LocalApiProgressSchema.parse(await saved.json()).mastery).toEqual(second.mastery);
    });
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
    const wrongMethod = await fetch(jobs, { method: "DELETE" });
    expect(wrongMethod.headers.get("allow")).toBe("GET, POST, OPTIONS");
    await assertError(wrongMethod, 405, "METHOD_NOT_ALLOWED");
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
