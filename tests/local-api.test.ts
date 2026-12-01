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
  LocalApiOutlineSchema, LocalApiPacksSchema, LocalApiProgressSchema, LocalApiQuizAttemptsSchema, LocalApiQuizGradeSchema,
  LocalApiTextbookSchema, OutlineProposalSchema, prepareStudyInput, ProviderFault, publicErrorMessage, SourcePackError,
} from "@study-builder/core";
import type { Curriculum, LocalJobService } from "@study-builder/core";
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
  const error = LocalApiErrorSchema.parse(await response.json()).error;
  expect(error).toMatchObject({ code, message: publicErrorMessage(code) });
  expect(error.retryable).toBe(code === "NOT_READY" || code === "OUTPUT_BUSY");
}

async function getJob(url: string) {
  const response = await fetch(url);
  expect(response.status).toBe(200);
  return GenerationJobSchema.parse(await response.json());
}

async function reviewedObjectives(curriculum: Curriculum) {
  const { pack } = await prepareStudyInput({ topic: curriculum.topic });
  const outcomes = new Map(pack.objectives.map(({ id, outcome }) => [id, outcome]));
  return curriculum.chapters.map(({ objectiveIds }) => objectiveIds.map((id) => ({ id, outcome: outcomes.get(id) })));
}

function expectReaderProjection({ chapters }: ReturnType<typeof LocalApiLessonSchema.parse>, profile: "beginner" | "backend") {
  const [first, second] = chapters;
  const stepId = first.id + "/content";
  expect(first).not.toHaveProperty("links");
  expect(second.links).toEqual([{ text: first.title, stepId }]);
  expect(second.intro.split("\n")[0]).toBe(`**먼저 읽을 장:** [${first.title}](#step/${stepId})`);
  expect(second.intro).not.toContain(`./${first.id}.md`);
  expect(second.steps[0].markdown).toContain(`**먼저 읽을 장:** [${first.id}](./${first.id}.md)`);

  const body = second.steps[0].sections[0].markdown;
  expect(body).toContain(`[${first.title}](#step/${stepId})에서 배운 예를 떠올리고, 추가로 연습할 질문을 하나 적어 보세요.`);
  expect(body).not.toMatch(/\.\/(?:chapter-1|missing)\.md/);
  expect(second.steps[0].markdown).toContain("[리소스 복습](./chapter-1.md)");
  expect(second.steps[0].markdown).toContain("[추가로 연습할 질문을 하나 적어 보세요](./missing.md)");

  const reviewByConcept: Record<string, string> = {
    rest: "핵심을 한 문장으로 요약해 봅니다.",
    "data-boundary": "익숙한 예와 비교해서 빈틈을 찾습니다.",
  };
  for (const { objectives, steps: [content, quiz] } of chapters) {
    expect(content.markdown.match(/^\*\*목표:\*\* .+$/gm)).toHaveLength(content.sections.length);
    for (const section of content.sections) {
      expect(section.markdown.split("\n").slice(0, 3)).toEqual([
        `## ${section.title}`, "", expect.stringMatching(/^\*\*학습 모드:\*\* .+/),
      ]);
      expect(section.markdown).not.toContain("**목표:**");
    }
    for (const { question, objectiveId, conceptIds } of quiz.items) {
      const outcome = objectives?.find(({ id }) => id === objectiveId)?.outcome;
      expect(outcome).toBeDefined();
      const questionEnd = question.indexOf("?") + 1;
      const prompt = question.slice(0, questionEnd);
      expect(prompt).toContain(outcome);
      expect(prompt.length).toBeGreaterThan(30);
      expect(question.length).toBeLessThanOrEqual(700);
      expect(question).not.toMatch(/^다음 목표|목표:/u);
      const expectedSuffix = profile === "beginner" ? "" : [
        reviewByConcept[conceptIds[0]], "가상 프로젝트: 대출 서비스 (homelab, java, spring).",
      ].filter(Boolean).join(" ");
      expect(question.slice(questionEnd).trim()).toBe(expectedSuffix);
    }
  }
}

async function waitForJob(url: string, ...statuses: string[]) {
  const deadline = Date.now() + 5_000;
  do {
    const job = await getJob(url);
    if (statuses.includes(job.status) || job.status === "failed") return job;
    await delay(10);
  } while (Date.now() < deadline);
  throw new Error("Local job did not reach " + statuses.join(" or "));
}

const waitTerminal = (url: string) => waitForJob(url, "done", "failed");
const bootApi = `import { startLocalApi } from "./packages/cli/dist/local-api.js";
  console.log((await startLocalApi({ root: process.argv[1], port: 0 })).baseUrl);`;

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
    await withApiProcess([bin, "serve", "--provider", "http", "--base-url", "https://example.invalid/v1",
      "--model", "test-model", "--port", "0"], async (base) => {
      const jobs = base + "/api/jobs";
      await assertError(await post(jobs, { topic: "msa", provider: "http", vaultPath: fixtureSelector }),
        400, "PROFILE_CONSENT_REQUIRED");
      await assertError(await post(jobs, { topic: "msa", provider: "codex", model: "test-model" }),
        400, "INVALID_REQUEST");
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
    const posted = await post(jobs, {
      topic: "msa", vaultPath: fixtureSelector, consent: true, level: "beginner", requireOutlineApproval: false,
    });
    expect(posted.status).toBe(202);
    const { id } = CreatedJobSchema.parse(await posted.json());
    const first = jobs + "/" + id;
    const secondJob = CreatedJobSchema.parse(await (await post(jobs, { topic: "msa", requireOutlineApproval: false })).json());
    const second = jobs + "/" + secondJob.id;
    try {
      await Promise.race([entered.promise, delay(3_000, undefined, { ref: false }).then(() => { throw new Error("provider hook not reached"); })]);
      expect(await getJob(first)).toMatchObject({ status: "running", stage: "curriculum" });
      expect(await getJob(second)).toMatchObject({ status: "queued", progress: 0 });
      for (const resource of ["textbook", "lesson", "draft", "outline", "progress", "quiz-attempts"]) {
        await assertError(await fetch(first + "/" + resource), 409, "NOT_READY");
      }
      await assertError(await fetch(second + "/draft"), 409, "NOT_READY");
      await assertError(await fetch(first + "/outline/approve", { method: "POST" }), 409, "NOT_READY");
      await assertError(await fetch(first + "/retry", { method: "POST" }), 409, "NOT_RETRYABLE");
      await assertError(await fetch(second + "/retry", { method: "POST" }), 409, "NOT_RETRYABLE");
      const listing = LocalApiJobsSchema.parse(await (await fetch(jobs)).json()).jobs;
      expect(listing.map(({ id, status, topic }) => ({ id, status, topic }))).toEqual([
        { id: secondJob.id, status: "queued", topic: "msa" },
        { id, status: "running", topic: "msa" },
      ]);
      expect(Date.parse(listing[0].createdAt)).toBeGreaterThanOrEqual(Date.parse(listing[1].createdAt));
      expect(listing).toEqual([await getJob(second), await getJob(first)]);
      expect(listing[0].level).toBeUndefined();
      expect(listing[0].usesVault).toBe(false);
      expect(listing[1]).toMatchObject({ level: "beginner", usesVault: true });
      expect(JSON.stringify(listing)).not.toMatch(/vaultPath|vault-backend-student/);
      await assertError(await post(first + "/quiz/chapter-1/answers", { answers: [] }), 409, "NOT_READY");
    } finally {
      release.resolve();
      const settled = await Promise.all([waitTerminal(first), waitTerminal(second)]);
      expect(settled.map(({ status }) => status)).toEqual(["done", "done"]);
    }
    expect(await getJob(first)).toMatchObject({ status: "done", progress: 1 });
    expect(LocalApiOutlineSchema.parse(await (await fetch(first + "/outline")).json()).approved).toBe(false);
    const approvedAfterPublication = await fetch(first + "/outline/approve", { method: "POST" });
    expect(LocalApiOutlineSchema.parse(await approvedAfterPublication.json()).approved).toBe(true);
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
        throw new ProviderFault("PROVIDER_TIMEOUT");
      }
      return mock.generate(request, signal);
    } };
    const liveProvider = { kind: "http" as const, model: "fixture-model", adapter: provider };
    const jobs = await start(createJobService({ root, liveProvider })) + "/api/jobs";
    // Exercise the live-provider request fields with an injected offline provider.
    const { id } = CreatedJobSchema.parse(await (await post(jobs, {
      topic: "msa", provider: "http", vaultPath: fixtureSelector, consent: true,
      shareProfile: true, requireOutlineApproval: false,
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
    expect(before).toMatchObject({ id, status: "failed", topic: "msa", error: { code: "PROVIDER_TIMEOUT", retryable: true } });
    await assertError(await fetch(job + "/draft"), 409, "NOT_READY");
    await stop();
    failDraft = false;
    const disabled = await start() + "/api/jobs/" + id;
    await assertError(await fetch(disabled + "/retry", { method: "POST" }), 400, "INVALID_REQUEST");
    expect(await getJob(disabled)).toEqual(before);
    await stop();
    const reopened = await start(createJobService({ root, liveProvider })) + "/api/jobs";
    job = reopened + "/" + id;
    const retry = await fetch(job + "/retry", { method: "POST" });
    expect(retry.status).toBe(202);
    expect(CreatedJobSchema.parse(await retry.json())).toEqual({ id, status: "queued" });
    const done = await waitTerminal(job);
    expect(done).toEqual({ id, status: "done", stage: "publish", progress: 1, topic: "msa", usesVault: true, createdAt: before.createdAt });
    expect(outlines).toBe(1);
    expect(LocalApiOutlineSchema.parse(await (await fetch(job + "/outline")).json()).approved).toBe(true);
    expect(LocalApiJobsSchema.parse(await (await fetch(reopened)).json()).jobs).toEqual([done]);
    await assertError(await fetch(job + "/retry", { method: "POST" }), 409, "NOT_RETRYABLE");
  });

  it("restores both approval gates across process restarts and publishes after approval", async () => {
    const jobs = await start() + "/api/jobs";
    const create = await post(jobs, { topic: "msa", requirePublishApproval: true });
    const { id } = CreatedJobSchema.parse(await create.json());
    const outline = await waitForJob(jobs + "/" + id, "awaiting_outline_approval");
    expect(outline).toMatchObject({ status: "awaiting_outline_approval", stage: "curriculum", progress: 3 / 7 });
    expect(outline).not.toHaveProperty("error");
    await stop();

    const args = ["--input-type=module", "-e", bootApi, root];
    await withApiProcess(args, async (base) => {
      const url = `${base}/api/jobs/${id}`;
      expect(await getJob(url)).toEqual(outline);
      expect(LocalApiOutlineSchema.parse(await (await fetch(url + "/outline")).json()).approved).toBe(false);
      for (const resource of ["lesson", "draft", "textbook", "quiz-attempts"]) {
        await assertError(await fetch(url + "/" + resource), 409, "NOT_READY");
      }
      await assertError(await fetch(url + "/steps/chapter-1%2Fcontent/read", { method: "POST" }), 409, "NOT_READY");
      await assertError(await fetch(url + "/exercises/missing/run", { method: "POST" }), 409, "NOT_READY");
      await assertError(await fetch(url + "/publish/approve", { method: "POST" }), 409, "NOT_READY");
      await assertError(await fetch(url + "/retry", { method: "POST" }), 409, "NOT_RETRYABLE");
      const approval = await fetch(url + "/outline/approve", { method: "POST" });
      expect(approval.status).toBe(200);
      expect(LocalApiOutlineSchema.parse(await approval.json()).approved).toBe(true);
      const next = await waitForJob(url, "awaiting_publish_approval");
      expect(next).toMatchObject({ status: "awaiting_publish_approval", stage: "assessments", progress: 6 / 7 });
      expect(next).not.toHaveProperty("error");
    });
    await withApiProcess(args, async (base) => {
      const url = `${base}/api/jobs/${id}`;
      expect(await getJob(url)).toMatchObject({ status: "awaiting_publish_approval", createdAt: outline.createdAt });
      for (const resource of ["lesson", "textbook", "quiz-attempts"]) {
        await assertError(await fetch(url + "/" + resource), 409, "NOT_READY");
      }
      await assertError(await fetch(url + "/retry", { method: "POST" }), 409, "NOT_RETRYABLE");
      const approvedOutline = LocalApiOutlineSchema.parse(await (await fetch(url + "/outline")).json());
      expect(approvedOutline.approved).toBe(true);
      const preview = await fetch(url + "/draft");
      expect(preview.status).toBe(200);
      const draft = LocalApiLessonSchema.parse(await preview.json());
      expect(draft.chapters.map(({ objectives }) => objectives)).toEqual(await reviewedObjectives(approvedOutline.curriculum));
      expectReaderProjection(draft, "beginner");
      expect(draft.chapters[0].intro).toBe("");
      expect(draft.chapters[1].intro).not.toContain("적용 맥락");
      expect(JSON.stringify(draft)).not.toMatch(/"correctIndex"|"rationale"|"hiddenSet"|"cases"|"privateSetDigest"|"excerpt"/);
      expect(await readdir(join(root, id))).not.toContain("bundle");
      expect(await readdir(join(root, id, ".study/stages"))).not.toContain("06-publish.json");
      const approve = () => fetch(url + "/publish/approve", { method: "POST" });
      expect(await (await approve()).json()).toEqual({ approved: true });
      expect(await waitTerminal(url)).toMatchObject({ status: "done", progress: 1 });
      expect(await (await approve()).json()).toEqual({ approved: true });
      expect(await (await fetch(url + "/lesson")).json()).toEqual(draft);
      expect(await (await fetch(url + "/draft")).json()).toEqual(draft);
    });
  });

  it("serves an ordered lesson with scoped citations and validates inert run and submit requests", async () => {
    const mock = createMockProvider();
    const jobs = await start(createJobService({ root, provider: {
      async generate(request, signal) {
        const result = await mock.generate(request, signal);
        if (request.stage !== "outline") return result;
        const outline = OutlineProposalSchema.parse(JSON.parse(result));
        // Distinguish the chapter's objective order from the reviewed pack's order.
        outline.chapters[0].sections.reverse();
        return JSON.stringify(outline);
      },
    } })) + "/api/jobs";
    const digest = await fixtureDigest(fixtureVaultPath);
    const { id } = CreatedJobSchema.parse(await (await post(jobs, {
      topic: "msa", vaultPath: fixtureSelector, requireOutlineApproval: false,
    })).json());
    const job = jobs + "/" + id;
    expect(await waitTerminal(job)).toMatchObject({ status: "done" });
    const response = await fetch(job + "/lesson");
    expect(response.status).toBe(200);
    const lesson = LocalApiLessonSchema.parse(await response.json());
    const draft = await fetch(job + "/draft");
    expect(draft.status).toBe(200);
    expect(await draft.json()).toEqual(lesson);
    const book = LocalApiTextbookSchema.parse(await (await fetch(job + "/textbook")).json());
    expect(lesson.chapters.map(({ id }) => id)).toEqual(book.chapters.map(({ id }) => id));
    expect(lesson.chapters.map(({ objectives }) => objectives)).toEqual(await reviewedObjectives(book.manifest));
    expectReaderProjection(lesson, "backend");
    for (const [i, { id, title, intro, steps }] of lesson.chapters.entries()) {
      const { markdown, title: chapterTitle, sections } = book.chapters[i];
      const quiz = book.quizzes[i];
      const exercise = book.exercises[i];
      expect(title).toBe(chapterTitle);
      expect(intro).toContain("**적용 맥락:** 가상의 대출 서비스에서");
      expect(intro).not.toMatch(/^#{1,2} |<a id=|학습 모드|참고 자료|\\\./m);
      expect(steps).toEqual([
        { type: "content", id: id + "/content", markdown, sections: steps[0].sections },
        { type: "quiz", id: id + "/quiz", quizId: quiz.id, items: quiz.items },
        { type: "exercise", id: id + "/exercise", exerciseId: exercise.id, spec: exercise },
      ]);
      expect(steps[0].sections.map(({ id, title, mastery }) => ({ id, title, mastery }))).toEqual(
        sections.map(({ id, title, mastery }) => ({ id, title, mastery })),
      );
      for (const section of steps[0].sections) {
        expect(markdown).toContain(`<a id="${section.id}"></a>\n\n## ${section.title}\n`);
        expect(section.markdown).not.toMatch(/\\[.#:-]/);
        expect(section.markdown).not.toMatch(/## 참고 자료|<a id=/);
        const citations = [...section.markdown.matchAll(/\[출처 (\d+)\]\(#source-([a-z0-9-]+)\)/g)]
          .map(([, n, sourceId]) => `${n}/${sourceId}`);
        expect(citations.length).toBeGreaterThan(0);
        expect(section.references.map(({ n, sourceId }) => `${n}/${sourceId}`)).toEqual([...new Set(citations)]);
      }
    }
    expect(JSON.stringify(lesson)).not.toMatch(/"correctIndex"|"rationale"|"hiddenSet"|"cases"|"excerpt"/);
    const stepId = lesson.chapters[0].steps[0].id;
    const encoded = await fetch(`${job}/steps/${encodeURIComponent(stepId)}/read`, { method: "POST" });
    expect(encoded.status).toBe(200);
    expect(await encoded.json()).toEqual({ stepId, read: true });
    const raw = await fetch(`${job}/steps/${stepId}/read`, {
      method: "POST", headers: { "Content-Type": "application/json", Origin: browserOrigin }, body: "{}",
    });
    expect(raw.status).toBe(200);
    expect(await raw.json()).toEqual({ stepId, read: true });
    await assertError(await fetch(`${job}/steps/missing%2Fquiz/read`, { method: "POST" }), 404, "NOT_FOUND");
    await assertError(await fetch(`${job}/steps/missing/quiz/read`, { method: "POST" }), 404, "NOT_FOUND");
    await assertError(await post(`${job}/steps/${stepId}/read`, { stepId: "missing/quiz" }), 400, "INVALID_REQUEST");
    const exercise = lesson.chapters[0].steps[2];
    for (const action of ["run", "submit"]) {
      const url = `${job}/exercises/${exercise.exerciseId}/${action}`;
      const file = { path: "src/풀이.mjs", content: "throw new Error('실행되면 안 됩니다')" };
      for (const res of [await fetch(url, { method: "POST" }), await post(url, { files: [file], stdin: "예시" })]) {
        expect(res.status).toBe(200);
        expect(LocalApiExerciseRunSchema.parse(await res.json())).toEqual({ status: "not_implemented" });
      }
      for (const path of ["../out", "src/../out", "/tmp/x", "C:/x", "C:x", "a\\b", "x\0", "x\n", "x\u0085", "a".repeat(201)]) {
        await assertError(await post(url, { files: [{ ...file, path }] }), 400, "INVALID_REQUEST");
      }
      for (const invalid of [null, {}, { code: "legacy" }, { files: [] }, { files: Array(9).fill(file) },
        { files: [{ ...file, content: "한".repeat(2800) }] }, { files: [file], stdin: "한".repeat(700) },
        { files: ["a", "b"].map((path) => ({ path, content: "x".repeat(6300) })) }]) {
        await assertError(await post(url, invalid), 400, "INVALID_REQUEST");
      }
      await assertError(await post(job + "/exercises/absent/" + action, { files: [file] }), 404, "EXERCISE_NOT_FOUND");
    }
    const progress = LocalApiProgressSchema.parse(await (await fetch(job + "/progress")).json());
    expect(progress.readSteps).toEqual([stepId]);
    expect(progress.runs.map(({ exerciseId, action }) => ({ exerciseId, action }))).toEqual(
      ["run", "run", "submit", "submit"].map((action) => ({ exerciseId: exercise.exerciseId, action })),
    );
    expect(await fixtureDigest(fixtureVaultPath)).toBe(digest);
  });

  it("returns book mastery, accumulates quiz evidence and reopens progress from disk", async () => {
    const jobs = await start() + "/api/jobs";
    const { id } = CreatedJobSchema.parse(await (await post(jobs, {
      topic: "msa", vaultPath: fixtureSelector, requireOutlineApproval: false,
    })).json());
    const job = jobs + "/" + id;
    expect(await waitTerminal(job)).toMatchObject({ status: "done" });
    const book = LocalApiTextbookSchema.parse(await (await fetch(job + "/textbook")).json());
    const progress = LocalApiProgressSchema.parse(await (await fetch(job + "/progress")).json());
    expect(await (await fetch(job + "/quiz-attempts")).json()).toEqual({ attempts: [] });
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
    const history = LocalApiQuizAttemptsSchema.parse(await (await fetch(job + "/quiz-attempts")).json());
    expect(history.attempts.map(({ submittedAt }) => submittedAt)).toEqual(history.attempts.map(({ submittedAt }) => submittedAt).sort());
    expect(history.attempts[0].id).not.toBe(history.attempts[1].id);
    expect(history.attempts.map(({ id, submittedAt, ...attempt }) => attempt)).toEqual(
      [first, second].map(({ quizId, score, total, results }) => ({
        quizId, score, total, answers: results.map(({ itemId, selectedIndex, correct }) => ({ itemId, selectedIndex, correct })),
      })),
    );
    for (const baseline of progress.mastery) {
      const count = quiz.items.filter(({ conceptIds }) => conceptIds.includes(baseline.conceptId)).length;
      const current = second.mastery.find(({ conceptId }) => conceptId === baseline.conceptId);
      expect(current).toEqual(count ? { ...baseline, answered: count * 2, correct: count, level: "partial" } : baseline);
    }
    await stop();
    await withApiProcess(["--input-type=module", "-e", bootApi, root], async (base) => {
      const saved = await fetch(`${base}/api/jobs/${id}/progress`);
      expect(saved.status).toBe(200);
      expect(LocalApiProgressSchema.parse(await saved.json()).mastery).toEqual(second.mastery);
      expect(await (await fetch(`${base}/api/jobs/${id}/quiz-attempts`)).json()).toEqual(history);
    });
  });

  it("returns the Korean intake error synchronously without a job or output", async () => {
    const jobs = await start() + "/api/jobs";
    const response = await post(jobs, { topic: "unreviewed-topic" });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: {
      code: "SOURCE_PACK_REQUIRED", retryable: false, message: publicErrorMessage("SOURCE_PACK_REQUIRED"),
    } });
    expect(await (await fetch(jobs)).json()).toEqual({ jobs: [] });
    expect(await readdir(root)).toEqual([]);
    await stop();
    const invalid = await start({ ...createJobService({ root }), async createJob() {
      throw new SourcePackError("INVALID_SOURCE_PACK");
    } });
    await assertError(await post(invalid + "/api/jobs", { topic: "msa" }), 400, "INVALID_SOURCE_PACK");
  });

  it("keeps mock jobs offline on a live server and enforces the configured kind, model and consent", async () => {
    let calls = 0;
    const adapter = { async generate() { calls++; throw new ProviderFault("PROVIDER_TIMEOUT"); } };
    api = await startLocalApi({ port: 0, root, liveProvider: { kind: "http", model: "configured", adapter } });
    const jobs = api.baseUrl + "/api/jobs";
    await assertError(await post(jobs, { topic: "msa", provider: "codex", model: "configured" }), 400, "INVALID_REQUEST");
    await assertError(await post(jobs, { topic: "msa", provider: "http", model: "different" }), 400, "INVALID_REQUEST");
    await assertError(await post(jobs, { topic: "msa", provider: "mock", model: "configured" }), 400, "INVALID_REQUEST");
    await assertError(await post(jobs, { topic: "msa", provider: "http", vaultPath: fixtureSelector }), 400, "PROFILE_CONSENT_REQUIRED");
    expect(await readdir(root)).toEqual([]);
    const accepted = await post(jobs, { topic: "  ＭＳＡ  ", requireOutlineApproval: false });
    expect(accepted.status).toBe(202);
    const { id } = CreatedJobSchema.parse(await accepted.json());
    expect(await waitTerminal(jobs + "/" + id)).toMatchObject({ status: "done" });
    expect(calls).toBe(0);
    const live = await post(jobs, { topic: "msa", provider: "http", model: "configured" });
    expect(live.status).toBe(202);
    expect(await waitTerminal(jobs + "/" + CreatedJobSchema.parse(await live.json()).id))
      .toMatchObject({ status: "failed", error: { code: "PROVIDER_TIMEOUT" } });
    expect(calls).toBe(1);
  });

  it("enforces mock-only selection on an injected service with a fixed output directory", async () => {
    const service = createJobService({ out: join(root, "book"), provider: createMockProvider() });
    const jobs = await start(service) + "/api/jobs";
    await assertError(await post(jobs, { topic: "msa", provider: "http", model: "fixture-model" }), 400, "INVALID_REQUEST");
    expect(await readdir(root)).toEqual([]);
    const created = CreatedJobSchema.parse(await (await post(jobs, { topic: "msa", requireOutlineApproval: false })).json());
    expect((await waitTerminal(jobs + "/" + created.id)).status).toBe("done");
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
    }), 400, "INVALID_REQUEST");
    await assertError(await post(jobs, { topic: "msa", provider: "http" }), 400, "INVALID_REQUEST");
    await assertError(await post(jobs, { topic: "msa", provider: "codex", model: "fixture-model" }), 400, "INVALID_REQUEST");
    await assertError(await post(jobs, { topic: "msa", requireOutlineApproval: "false" }), 400, "INVALID_REQUEST");
    await assertError(await post(jobs, { topic: "msa", requirePublishApproval: 1 }), 400, "INVALID_REQUEST");
    expect(await readdir(root)).toEqual([]);
  });
});
