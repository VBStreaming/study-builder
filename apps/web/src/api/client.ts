/**
 * API client for the GUI.
 *
 * - `HttpApi` talks to the local API v1 (docs/api/local-api.md), by default through the
 *   Vite dev proxy at /api -> http://127.0.0.1:4317.
 * - `MockApi` serves responses recorded from that API (src/mock/fixtures, see
 *   scripts/sync-fixtures.mjs) and simulates jobs, failure/retry, outline approval,
 *   quiz attempts and mastery in localStorage with the same rules as the server.
 *
 * Mode (first match wins): `?api=mock|http`, `VITE_API_MODE=mock|http|auto`,
 * auto = GET /api/health answers within 1.5s -> http, otherwise mock.
 */
import {
  PIPELINE_STAGES,
  type ApiMode, type ConceptProgress, type CreateJobInput, type Evidence, type ExerciseRunInput, type ExerciseSpec, type Job, type JobLevel, type JobStatus,
  type Lesson, type LessonStep, type Mastery, type MasteryLevel, type Outline, type Pack, type QuizAnswer,
  type QuizGrade, type QuizItem, type RunResponse, type StudyApi,
} from "./types";
import packsFixture from "../mock/fixtures/packs.json";
import beginnerFixture from "../mock/fixtures/msa-beginner.json";
import backendFixture from "../mock/fixtures/msa-backend.json";

/* ---------- normalisers (defensive; the API is the source of truth) ---------- */

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, d = ""): string => (typeof v === "string" ? v : d);
const num = (v: unknown, d = 0): number => (typeof v === "number" && Number.isFinite(v) ? v : d);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strs = (v: unknown): string[] => arr(v).filter((x): x is string => typeof x === "string");
const level = (v: unknown): MasteryLevel => (v === "known" || v === "partial" ? v : "unknown");
const isJobLevel = (v: unknown): v is JobLevel => v === "beginner" || v === "intermediate" || v === "advanced";

function normMastery(v: unknown): Mastery {
  const m = isObj(v) ? v : {};
  // v1: path / concept / reason only. Anything excerpt-like is dropped on purpose.
  const evidence: Evidence[] = arr(m.evidence).filter(isObj).map((e) => ({ notePath: str(e.notePath), concept: str(e.concept), reason: str(e.reason) }));
  return { level: level(m.level), confidence: num(m.confidence), evidence };
}

const STATUSES: JobStatus[] = ["queued", "running", "awaiting_outline_approval", "awaiting_publish_approval", "done", "failed"];
function normJob(v: unknown, fallbackId = ""): Job {
  const j = isObj(v) ? v : {};
  const e = isObj(j.error) ? j.error : null;
  return {
    id: str(j.id, fallbackId),
    status: STATUSES.includes(j.status as JobStatus) ? (j.status as JobStatus) : "queued",
    topic: str(j.topic), ...(isJobLevel(j.level) ? { level: j.level } : {}),
    usesVault: j.usesVault === true, createdAt: str(j.createdAt),
    stage: typeof j.stage === "string" ? j.stage : null,
    progress: Math.max(0, Math.min(1, num(j.progress))),
    error: e ? { code: str(e.code, "ERROR"), retryable: e.retryable === true, message: str(e.message) } : null,
  };
}

function normOutline(v: unknown): Outline {
  const o = isObj(v) ? v : {};
  const c = isObj(o.curriculum) ? o.curriculum : {};
  return {
    approved: o.approved === true,
    curriculum: {
      title: str(c.title), topic: str(c.topic), language: str(c.language, "ko"),
      modules: arr(c.modules).filter(isObj).map((m) => ({ id: str(m.id), title: str(m.title), chapterIds: strs(m.chapterIds) })),
      chapters: arr(c.chapters).filter(isObj).map((ch) => ({
        id: str(ch.id), title: str(ch.title), conceptIds: strs(ch.conceptIds), objectiveIds: strs(ch.objectiveIds), prerequisiteIds: strs(ch.prerequisiteIds),
        mastery: normMastery(ch.mastery),
        sections: arr(ch.sections).filter(isObj).map((s) => ({ id: str(s.id), title: str(s.title), conceptId: str(s.conceptId), objectiveId: str(s.objectiveId), activity: str(s.activity), mastery: normMastery(s.mastery) })),
      })),
    },
  };
}

function normItem(v: Json, i: number): QuizItem {
  return { id: str(v.id, `item-${i + 1}`), question: str(v.question), options: strs(v.options), objectiveId: str(v.objectiveId), claimIds: strs(v.claimIds), conceptIds: strs(v.conceptIds) };
}
function normSpec(v: unknown): ExerciseSpec {
  const s = isObj(v) ? v : {};
  const d = isObj(s.deliverable) ? s.deliverable : null;
  return {
    id: str(s.id), chapterId: str(s.chapterId), title: str(s.title), problem: str(s.problem), language: str(s.language, "text"),
    deliverable: d ? { kind: str(d.kind), entry: str(d.entry), functionName: typeof d.functionName === "string" ? d.functionName : undefined } : null,
    starterFiles: arr(s.starterFiles).filter(isObj).map((f) => ({ path: str(f.path), content: str(f.content) })),
    publicExamples: arr(s.publicExamples).filter(isObj).map((e, i) => ({ id: str(e.id, `example-${i + 1}`), input: str(e.input), expected: str(e.expected) })),
    criteria: arr(s.criteria).filter(isObj).map((c, i) => ({ id: str(c.id, `criterion-${i + 1}`), description: str(c.description), measure: str(c.measure) })),
    conceptIds: strs(s.conceptIds),
    hiddenCaseCount: typeof s.hiddenCaseCount === "number" ? s.hiddenCaseCount : null,
  };
}
function normLesson(v: unknown): Lesson {
  const l = isObj(v) ? v : {};
  return {
    chapters: arr(l.chapters).filter(isObj).map((c) => ({
      id: str(c.id), title: str(c.title),
      steps: arr(c.steps).filter(isObj).flatMap((s): LessonStep[] => {
        const id = str(s.id);
        if (s.type === "content") return [{
          type: "content", id, markdown: str(s.markdown),
          sections: arr(s.sections).filter(isObj).map((section) => ({
            id: str(section.id), title: str(section.title), markdown: str(section.markdown), mastery: normMastery(section.mastery),
            references: arr(section.references).filter(isObj).map((ref) => ({
              sourceId: str(ref.sourceId), title: str(ref.title), url: str(ref.url), locator: str(ref.locator), n: num(ref.n),
            })),
          })),
        }];
        if (s.type === "quiz") return [{ type: "quiz", id, quizId: str(s.quizId), items: arr(s.items).filter(isObj).map(normItem) }];
        if (s.type === "exercise") return [{ type: "exercise", id, exerciseId: str(s.exerciseId), spec: normSpec(s.spec) }];
        return [];
      }),
    })),
  };
}
function normProgress(v: unknown): ConceptProgress[] {
  return arr(v).filter(isObj).map((m) => ({ conceptId: str(m.conceptId), baseline: normMastery(m.baseline), level: level(m.level), answered: num(m.answered), correct: num(m.correct) }));
}
function normGrade(v: unknown, quizId: string): QuizGrade {
  const g = isObj(v) ? v : {};
  return {
    quizId: str(g.quizId, quizId), score: num(g.score), total: num(g.total),
    results: arr(g.results).filter(isObj).map((r) => ({ itemId: str(r.itemId), selectedIndex: num(r.selectedIndex, -1), correctIndex: num(r.correctIndex, -1), correct: r.correct === true, rationale: str(r.rationale) })),
    mastery: normProgress(g.mastery),
  };
}
function normPack(v: unknown): Pack | null {
  if (!isObj(v)) return null;
  return { id: str(v.id), topics: strs(v.topics), concepts: arr(v.concepts).filter(isObj).map((c) => ({ id: str(c.id), label: str(c.label, str(c.id)), aliases: strs(c.aliases) })) };
}

/* ---------- errors ---------- */

const ERROR_TEXT: Record<string, string> = {
  NOT_READY: "아직 준비되지 않았습니다.",
  NOT_RETRYABLE: "다시 시도할 수 없는 작업입니다.",
  OUTPUT_BUSY: "다른 작업이 쓰는 중입니다.",
  INVALID_ANSWERS: "답안이 올바르지 않습니다.",
  INTERNAL_ERROR: "서버 내부 오류",
  SOURCE_PACK_REQUIRED: "이 주제에 맞는 학습 자료 묶음이 필요합니다.",
  PROVIDER_TIMEOUT: "생성 서비스의 응답 시간이 초과되었습니다.",
  INVALID_REQUEST: "요청 형식 오류",
  FORBIDDEN_ORIGIN: "요청 출처 거부",
  NOT_FOUND: "찾을 수 없습니다.",
};
export function errorMessage(code: string): string {
  return ERROR_TEXT[code] ?? code ?? "ERROR";
}

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, readonly retryable = false, message?: string) {
    super(`${message || errorMessage(code)} (${status} ${code})`);
  }
}

/* ---------- HTTP ---------- */

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, "") ?? "";

async function http(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<{ status: number; body: unknown }> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), init?.timeoutMs ?? 10000);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: ctl.signal,
      headers: { accept: "application/json", ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers },
    });
    const text = await res.text();
    let body: unknown = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = text; }
    if (!res.ok) {
      const error = isObj(body) && isObj(body.error) ? body.error : {};
      throw new ApiError(res.status, str(error.code, "ERROR"), error.retryable === true, str(error.message));
    }
    return { status: res.status, body };
  } finally {
    clearTimeout(t);
  }
}
const get = async (p: string) => (await http(p)).body;
const post = async (p: string, body?: unknown) => (await http(p, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) })).body;
const notReady = (e: unknown) => e instanceof ApiError && e.status === 409 && e.code === "NOT_READY";
const J = (id: string) => `/api/jobs/${encodeURIComponent(id)}`;

class HttpApi implements StudyApi {
  readonly mode = "http" as const;
  async health() {
    try { await http("/api/health", { timeoutMs: 1500 }); return { ok: true }; } catch (e) { return { ok: false, detail: String(e) }; }
  }
  async listPacks() {
    const b = await get("/api/packs");
    return arr(isObj(b) ? b.packs : b).map(normPack).filter((p): p is Pack => p !== null);
  }
  async listJobs() {
    const b = await get("/api/jobs");
    return arr(isObj(b) ? b.jobs : null).map((j) => normJob(j));
  }
  async createJob(input: CreateJobInput) {
    const j = normJob(await post("/api/jobs", input));
    return { id: j.id, status: j.status };
  }
  async getJob(id: string) { return normJob(await get(J(id)), id); }
  async retryJob(id: string) {
    const j = normJob(await post(`${J(id)}/retry`), id);
    return { id: j.id, status: j.status };
  }
  async getOutline(jobId: string) {
    try { return normOutline(await get(`${J(jobId)}/outline`)); } catch (e) { if (notReady(e)) return null; throw e; }
  }
  async approveOutline(jobId: string) { return normOutline(await post(`${J(jobId)}/outline/approve`)); }
  async approvePublish(jobId: string) {
    const result = await post(`${J(jobId)}/publish/approve`);
    return { approved: isObj(result) && result.approved === true };
  }
  async getLesson(jobId: string) {
    try { return normLesson(await get(`${J(jobId)}/lesson`)); } catch (e) { if (notReady(e)) return null; throw e; }
  }
  async getProgress(jobId: string) {
    const b = await get(`${J(jobId)}/progress`);
    return normProgress(isObj(b) ? b.mastery : null);
  }
  async submitQuiz(jobId: string, quizId: string, answers: QuizAnswer[]) {
    return normGrade(await post(`${J(jobId)}/quiz/${encodeURIComponent(quizId)}/answers`, { answers }), quizId);
  }
  async runExercise(jobId: string, exerciseId: string, input?: ExerciseRunInput) {
    const r = await http(`${J(jobId)}/exercises/${encodeURIComponent(exerciseId)}/run`, { method: "POST", body: JSON.stringify(input) });
    return { httpStatus: r.status, body: isObj(r.body) ? r.body : { value: r.body } };
  }
}

/* ---------- Mock (same shapes, recorded fixtures) ---------- */

interface Fixture {
  request: CreateJobInput;
  outline: unknown;
  lesson: unknown;
  baseline: { mastery: unknown };
  key: Record<string, { correctIndex: number; rationale: string }>;
}
const FIXTURES: Record<string, Fixture> = { "msa-beginner": beginnerFixture as Fixture, "msa-backend": backendFixture as Fixture };

interface MockJob {
  id: string; topic: string; level?: JobLevel; vaultPath?: string; createdAt: string;
  /** ms epoch the (re)run started */
  startedAt: number;
  fixture: string;
  fail?: { stage: string; code: string; retryable: boolean } | null;
  requireOutlineApproval?: boolean;
  requirePublishApproval?: boolean;
  approved?: boolean;
  publishApproved?: boolean;
  attempts?: { quizId: string; answers: QuizAnswer[] }[];
}

export const DEMO_JOBS: MockJob[] = [
  { id: "demo-msa-beginner", topic: "msa", level: "beginner", createdAt: "2026-11-30T01:00:00.000Z", startedAt: 0, fixture: "msa-beginner" },
  { id: "demo-msa-backend", topic: "msa", level: "intermediate", vaultPath: "fixtures/vault-backend-student", createdAt: "2026-11-30T02:00:00.000Z", startedAt: 0, fixture: "msa-backend" },
];
const MOCK_KEY = "sb.mock.jobs";
const STAGE_MS = 650;
const OUTLINE_COMPLETE = PIPELINE_STAGES.findIndex((s) => s.id === "curriculum") + 1;
const PUBLISH_START = PIPELINE_STAGES.findIndex((s) => s.id === "publish");
let failNext = false;
export const setMockFailNext = (v: boolean) => { failNext = v; };
export const getMockFailNext = () => failNext;

const mockPacks = (packsFixture as unknown[]).map(normPack).filter((p): p is Pack => p !== null);
const known = (topic: string) => mockPacks.some((p) => p.id === topic.toLowerCase() || p.topics.some((t) => t.toLowerCase() === topic.toLowerCase()));
const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));

class MockApi implements StudyApi {
  readonly mode = "mock" as const;
  private read(): MockJob[] {
    let mine: MockJob[] = [];
    try { const v = JSON.parse(localStorage.getItem(MOCK_KEY) ?? "[]"); if (Array.isArray(v)) mine = v; } catch { /* empty */ }
    const ids = new Set(mine.map((j) => j.id));
    return [...mine, ...DEMO_JOBS.filter((d) => !ids.has(d.id)).map((d) => ({ ...d }))];
  }
  private write(job: MockJob) {
    const all = this.read().filter((j) => j.id !== job.id);
    localStorage.setItem(MOCK_KEY, JSON.stringify([job, ...all]));
  }
  private find(id: string): MockJob {
    const j = this.read().find((x) => x.id === id);
    if (!j) throw new ApiError(404, "NOT_FOUND");
    return j;
  }
  private state(j: MockJob): Job {
    const n = PIPELINE_STAGES.length;
    const done = j.startedAt === 0 ? n : Math.min(n, Math.floor((Date.now() - j.startedAt) / STAGE_MS));
    const meta = { id: j.id, topic: j.topic, ...(isJobLevel(j.level) ? { level: j.level } : {}), usesVault: Boolean(j.vaultPath), createdAt: j.createdAt };
    const gate = j.requireOutlineApproval && !j.approved ? OUTLINE_COMPLETE
      : j.requirePublishApproval && !j.publishApproved ? PUBLISH_START : n;
    const failAt = PIPELINE_STAGES.findIndex((s) => s.id === j.fail?.stage);
    if (j.fail && failAt < gate && done >= failAt) {
      return { ...meta, status: "failed", stage: j.fail.stage, progress: failAt / n,
        error: { code: j.fail.code, retryable: j.fail.retryable, message: errorMessage(j.fail.code) } };
    }
    if (done >= gate && gate < n) {
      return gate === OUTLINE_COMPLETE
        ? { ...meta, status: "awaiting_outline_approval", stage: "curriculum", progress: gate / n }
        : { ...meta, status: "awaiting_publish_approval", stage: "assessments", progress: gate / n };
    }
    if (done >= n) return { ...meta, status: "done", stage: "publish", progress: 1 };
    if (j.startedAt > Date.now() - 300) return { ...meta, status: "queued", stage: null, progress: 0 };
    return { ...meta, status: "running", stage: PIPELINE_STAGES[done]!.id, progress: done / n };
  }
  private ready(id: string, after: "curriculum" | "publish") {
    const j = this.find(id);
    const s = this.state(j);
    const need = PIPELINE_STAGES.findIndex((x) => x.id === after);
    const at = s.status === "done" ? PIPELINE_STAGES.length : s.stage ? PIPELINE_STAGES.findIndex((x) => x.id === s.stage) : -1;
    const ok = after === "publish" ? s.status === "done" : s.status === "awaiting_outline_approval" || at > need;
    if (!ok) throw new ApiError(409, "NOT_READY", true);
    return j;
  }

  async health() { return { ok: true }; }
  async listPacks() { await delay(60); return mockPacks; }
  async listJobs() {
    await delay(60);
    return this.read().map((j) => this.state(j))
      .sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : a.id.localeCompare(b.id)));
  }
  async createJob(input: CreateJobInput) {
    await delay();
    if (!input.topic.trim()) throw new ApiError(400, "INVALID_REQUEST");
    if (input.vaultPath && input.vaultPath !== "fixtures/vault-backend-student") throw new ApiError(400, "INVALID_REQUEST");
    const id = `mock-${Math.random().toString(36).slice(2, 10)}`;
    const fail = !known(input.topic) ? { stage: "request", code: "SOURCE_PACK_REQUIRED", retryable: false }
      : failNext ? { stage: "verification", code: "PROVIDER_TIMEOUT", retryable: true } : null;
    failNext = false;
    this.write({
      id, topic: input.topic.trim(), level: input.level, vaultPath: input.vaultPath, createdAt: new Date().toISOString(),
      startedAt: Date.now(), fixture: input.vaultPath ? "msa-backend" : "msa-beginner", fail,
      requireOutlineApproval: input.requireOutlineApproval ?? true, requirePublishApproval: input.requirePublishApproval ?? false,
    });
    return { id, status: "queued" as const };
  }
  async getJob(id: string) { await delay(40); return this.state(this.find(id)); }
  async retryJob(id: string) {
    await delay();
    const j = this.find(id);
    const state = this.state(j);
    if (state.status !== "failed" || !state.error?.retryable) throw new ApiError(409, "NOT_RETRYABLE");
    this.write({ ...j, startedAt: Date.now(), fail: null });
    return { id, status: "queued" as const };
  }
  async getOutline(jobId: string) {
    await delay(60);
    let j: MockJob;
    try { j = this.ready(jobId, "curriculum"); } catch (e) { if (notReady(e)) return null; throw e; }
    return { ...normOutline(FIXTURES[j.fixture]!.outline), approved: j.approved === true };
  }
  async approveOutline(jobId: string) {
    await delay();
    const j = this.ready(jobId, "curriculum");
    const waiting = this.state(j).status === "awaiting_outline_approval";
    this.write({ ...j, approved: true, startedAt: waiting ? Date.now() - STAGE_MS * OUTLINE_COMPLETE : j.startedAt });
    return { ...normOutline(FIXTURES[j.fixture]!.outline), approved: true };
  }
  async approvePublish(jobId: string) {
    await delay();
    const j = this.find(jobId);
    if (j.requirePublishApproval && j.publishApproved) return { approved: true };
    if (this.state(j).status !== "awaiting_publish_approval") throw new ApiError(409, "NOT_READY", true);
    this.write({ ...j, publishApproved: true, startedAt: Date.now() - STAGE_MS * PUBLISH_START });
    return { approved: true };
  }
  async getLesson(jobId: string) {
    await delay(80);
    let j: MockJob;
    try { j = this.ready(jobId, "publish"); } catch (e) { if (notReady(e)) return null; throw e; }
    return normLesson(FIXTURES[j.fixture]!.lesson);
  }
  /** Mirrors packages/core/src/service/progress.ts: baseline per concept, then every attempt's items. */
  private mastery(j: MockJob): ConceptProgress[] {
    const f = FIXTURES[j.fixture]!;
    const concepts = new Map(normProgress(f.baseline.mastery).map((c) => [c.conceptId, { ...c, level: c.baseline.level, answered: 0, correct: 0 }]));
    const lesson = normLesson(f.lesson);
    for (const a of j.attempts ?? []) {
      const quiz = lesson.chapters.flatMap((c) => c.steps).find((s) => s.type === "quiz" && s.quizId === a.quizId);
      if (!quiz || quiz.type !== "quiz") continue;
      for (const it of quiz.items) {
        const correct = a.answers.find((x) => x.itemId === it.id)?.selectedIndex === f.key[it.id]?.correctIndex;
        for (const cid of it.conceptIds) {
          const c = concepts.get(cid);
          if (!c) continue;
          c.answered++;
          if (correct) c.correct++;
          c.level = c.correct === 0 ? "unknown" : c.correct === c.answered ? "known" : "partial";
        }
      }
    }
    return [...concepts.values()];
  }
  async getProgress(jobId: string) { await delay(60); return this.mastery(this.ready(jobId, "publish")); }
  async submitQuiz(jobId: string, quizId: string, answers: QuizAnswer[]) {
    await delay(160);
    const j = this.ready(jobId, "publish");
    const f = FIXTURES[j.fixture]!;
    const quiz = normLesson(f.lesson).chapters.flatMap((c) => c.steps).find((s) => s.type === "quiz" && s.quizId === quizId);
    if (!quiz || quiz.type !== "quiz") throw new ApiError(404, "QUIZ_NOT_FOUND");
    const sel = new Map(answers.map((a) => [a.itemId, a.selectedIndex]));
    if (sel.size !== answers.length || answers.length !== quiz.items.length) throw new ApiError(400, "INVALID_ANSWERS");
    const results = quiz.items.map((it) => {
      const s = sel.get(it.id);
      if (s === undefined || s < 0 || s >= it.options.length) throw new ApiError(400, "INVALID_ANSWERS");
      const k = f.key[it.id]!;
      return { itemId: it.id, selectedIndex: s, correctIndex: k.correctIndex, correct: s === k.correctIndex, rationale: k.rationale };
    });
    const next = { ...j, attempts: [...(j.attempts ?? []), { quizId, answers }] };
    this.write(next);
    return { quizId, score: results.filter((r) => r.correct).length, total: results.length, results, mastery: this.mastery(next) };
  }
  async runExercise(jobId: string, exerciseId: string, _input?: ExerciseRunInput): Promise<RunResponse> {
    await delay(200);
    const j = this.ready(jobId, "publish");
    const ok = normLesson(FIXTURES[j.fixture]!.lesson).chapters.some((c) => c.steps.some((s) => s.type === "exercise" && s.exerciseId === exerciseId));
    if (!ok) throw new ApiError(404, "EXERCISE_NOT_FOUND");
    return { httpStatus: 200, body: { status: "not_implemented" } };
  }
}

export async function createApi(): Promise<StudyApi> {
  const q = new URLSearchParams(location.search).get("api");
  const env = (import.meta.env.VITE_API_MODE as string | undefined) ?? "auto";
  const wanted: ApiMode | "auto" = q === "mock" || q === "http" ? q : env === "mock" || env === "http" ? env : "auto";
  if (wanted === "mock") return new MockApi();
  const httpApi = new HttpApi();
  if (wanted === "http") return httpApi;
  return (await httpApi.health()).ok ? httpApi : new MockApi();
}
