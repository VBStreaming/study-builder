/**
 * API client for the GUI.
 *
 * - `HttpApi` talks to the local API v1 (docs/api/local-api.md), by default through the
 *   Vite dev proxy at /api -> http://127.0.0.1:4317.
 * - `MockApi` serves responses recorded from that API (src/mock/fixtures, see
 *   scripts/sync-fixtures.mjs) and simulates jobs, both approval gates, failure/retry,
 *   quiz attempts and mastery in localStorage with the same rules as the server.
 *
 * Mode (first match wins): `?api=mock|http`, `VITE_API_MODE=mock|http|auto`,
 * auto = GET /api/health answers within 1.5s -> http, otherwise mock.
 */
import {
  PIPELINE_STAGES,
  type ApiMode, type ConceptProgress, type CreateJobInput, type Evidence, type ExerciseAction, type ExerciseRun, type ExerciseSpec, type ExerciseSubmission,
  type Job, type JobLevel, type JobStatus, type Lesson, type LessonStep, type Mastery, type MasteryLevel, type Outline, type Pack,
  type QuizAnswer, type QuizAttempt, type QuizGrade, type QuizItem, type RunResponse, type StudyApi,
} from "./types";
import packsFixture from "../mock/fixtures/packs.json";
import beginnerFixture from "../mock/fixtures/msa-beginner.json";
import backendFixture from "../mock/fixtures/msa-backend.json";
import errorsFixture from "../mock/fixtures/errors.json";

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
const opt = <K extends string, V>(k: K, v: V | undefined): { [P in K]?: V } => (v === undefined ? {} : ({ [k]: v } as { [P in K]?: V }));
const optStr = (v: unknown) => (typeof v === "string" ? v : undefined);
const optNum = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
function normSpec(v: unknown): ExerciseSpec {
  const s = isObj(v) ? v : {};
  const d = isObj(s.deliverable) ? s.deliverable : null;
  const ad = isObj(s.adapter) ? s.adapter : null;
  const rt = isObj(s.runtime) ? s.runtime : null;
  const lm = isObj(s.limits) ? s.limits : null;
  const mf = isObj(s.masteryFeedback) ? s.masteryFeedback : null;
  return {
    schemaVersion: str(s.schemaVersion), id: str(s.id), chapterId: str(s.chapterId), conceptIds: strs(s.conceptIds), objectiveIds: strs(s.objectiveIds),
    title: str(s.title), problem: str(s.problem), language: str(s.language, "text"),
    deliverable: d ? { kind: str(d.kind), entry: str(d.entry), ...opt("functionName", optStr(d.functionName)) } : null,
    adapter: ad ? { id: str(ad.id), version: num(ad.version) } : null,
    runtime: rt ? { image: str(rt.image), ...opt("buildCommandId", optStr(rt.buildCommandId)) } : null,
    limits: lm ? { timeMs: num(lm.timeMs), memoryMb: num(lm.memoryMb), ...opt("outputKb", optNum(lm.outputKb)), ...(lm.network === false ? { network: false as const } : {}) } : null,
    starterFiles: arr(s.starterFiles).filter(isObj).map((f) => ({ path: str(f.path), content: str(f.content), ...(typeof f.editable === "boolean" ? { editable: f.editable } : {}) })),
    publicExamples: arr(s.publicExamples).filter(isObj).map((e, i) => ({
      id: str(e.id, `example-${i + 1}`), input: str(e.input), expected: str(e.expected),
      ...opt("compare", optStr(e.compare)), ...(Array.isArray(e.conceptIds) ? { conceptIds: strs(e.conceptIds) } : {}), ...opt("explanation", optStr(e.explanation)),
    })),
    criteria: arr(s.criteria).filter(isObj).map((c, i) => ({
      id: str(c.id, `criterion-${i + 1}`), description: str(c.description), measure: str(c.measure),
      ...opt("threshold", optNum(c.threshold)), ...opt("objectiveId", optStr(c.objectiveId)),
    })),
    ...(mf ? { masteryFeedback: { ...opt("onFailConceptState", optStr(mf.onFailConceptState)), ...opt("onPassConceptState", optStr(mf.onPassConceptState)) } } : {}),
    hiddenSetId: str(s.hiddenSetId),
    hiddenCaseCount: typeof s.hiddenCaseCount === "number" ? s.hiddenCaseCount : null,
  };
}
function normLesson(v: unknown): Lesson {
  const l = isObj(v) ? v : {};
  return {
    chapters: arr(l.chapters).filter(isObj).map((c) => ({
      id: str(c.id), title: str(c.title), intro: str(c.intro),
      ...(Array.isArray(c.links) ? {
        links: c.links.filter(isObj).map((link) => ({ text: str(link.text), stepId: str(link.stepId) })),
      } : {}),
      ...(Array.isArray(c.objectives) ? {
        objectives: c.objectives.filter(isObj).map((o) => ({ id: str(o.id), outcome: str(o.outcome) })),
      } : {}),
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
function normAttempt(v: unknown): QuizAttempt | null {
  if (!isObj(v)) return null;
  return {
    id: str(v.id), quizId: str(v.quizId), submittedAt: str(v.submittedAt), score: num(v.score), total: num(v.total),
    answers: arr(v.answers).filter(isObj).map((a) => ({ itemId: str(a.itemId), selectedIndex: num(a.selectedIndex, -1), correct: a.correct === true })),
  };
}
function normPack(v: unknown): Pack | null {
  if (!isObj(v)) return null;
  return { id: str(v.id), topics: strs(v.topics), concepts: arr(v.concepts).filter(isObj).map((c) => ({ id: str(c.id), label: str(c.label, str(c.id)), aliases: strs(c.aliases) })) };
}

/* ---------- errors ---------- */

/** Fallback only: the server's `error.message` (Korean) wins whenever it is present. */
const ERROR_TEXT: Record<string, string> = {
  NOT_READY: "아직 준비되지 않았습니다.",
  NOT_RETRYABLE: "다시 시도할 수 없는 작업입니다.",
  OUTPUT_BUSY: "다른 작업이 쓰는 중입니다.",
  INVALID_ANSWERS: "답안이 올바르지 않습니다.",
  INVALID_REQUEST: "요청 형식 오류",
  INTERNAL_ERROR: "서버 내부 오류",
  SOURCE_PACK_REQUIRED: "이 주제에 맞는 학습 자료 묶음이 필요합니다.",
  PROVIDER_TIMEOUT: "생성 서비스의 응답 시간이 초과되었습니다.",
  PROVIDER_TRANSPORT: "생성 서비스에 연결할 수 없습니다.",
  FORBIDDEN_ORIGIN: "요청 출처 거부",
  NOT_FOUND: "찾을 수 없습니다.",
  QUIZ_NOT_FOUND: "퀴즈를 찾을 수 없습니다.",
  EXERCISE_NOT_FOUND: "실습 문제를 찾을 수 없습니다.",
  NETWORK: "서버에 연결할 수 없습니다.",
};
export function errorMessage(code: string, message?: string | null): string {
  return message || ERROR_TEXT[code] || code || "ERROR";
}

/** `message` is what the user sees (server Korean text first); `code` stays available for a small mono tag. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, readonly retryable = false, readonly serverMessage?: string) {
    super(errorMessage(code, serverMessage));
  }
  /** The error envelope as the server sent it (`{"error":{code,retryable,message}}`), for the console. */
  get body() { return { error: { code: this.code, retryable: this.retryable, ...(this.serverMessage ? { message: this.serverMessage } : {}) } }; }
}
export const errorCode = (e: unknown) => (e instanceof ApiError ? e.code : null);
export const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/* ---------- HTTP ---------- */

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, "") ?? "";

async function http(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<{ status: number; body: unknown }> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), init?.timeoutMs ?? 10000);
  try {
    let res: Response;
    try {
      res = await fetch(`${API_BASE}${path}`, {
        ...init,
        signal: ctl.signal,
        headers: { accept: "application/json", ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers },
      });
    } catch {
      throw new ApiError(0, "NETWORK");
    }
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
  private async lesson(jobId: string, resource: "lesson" | "draft") {
    try { return normLesson(await get(`${J(jobId)}/${resource}`)); } catch (e) { if (notReady(e)) return null; throw e; }
  }
  getLesson(jobId: string) { return this.lesson(jobId, "lesson"); }
  getDraft(jobId: string) { return this.lesson(jobId, "draft"); }
  async getProgress(jobId: string) {
    const value = await get(`${J(jobId)}/progress`);
    const b = isObj(value) ? value : {};
    const runs = arr(b.runs).filter(isObj).flatMap((r): ExerciseRun[] => r.action === "run" || r.action === "submit"
      ? [{ exerciseId: str(r.exerciseId), action: r.action, at: str(r.at) }] : []);
    return { mastery: normProgress(b.mastery), readSteps: strs(b.readSteps), runs };
  }
  async markStepRead(jobId: string, stepId: string) {
    await post(`${J(jobId)}/steps/${encodeURIComponent(stepId)}/read`);
  }
  markStepReadOnExit(jobId: string, stepId: string) {
    try {
      void fetch(`${API_BASE}${J(jobId)}/steps/${encodeURIComponent(stepId)}/read`, { method: "POST", keepalive: true }).catch(() => {});
    } catch { /* page is going away; nothing to report */ }
  }
  async submitQuiz(jobId: string, quizId: string, answers: QuizAnswer[]) {
    return normGrade(await post(`${J(jobId)}/quiz/${encodeURIComponent(quizId)}/answers`, { answers }), quizId);
  }
  async listQuizAttempts(jobId: string) {
    const b = await get(`${J(jobId)}/quiz-attempts`);
    return arr(isObj(b) ? b.attempts : null).map(normAttempt).filter((a): a is QuizAttempt => a !== null);
  }
  async exercise(jobId: string, exerciseId: string, action: ExerciseAction, body: ExerciseSubmission) {
    const r = await http(`${J(jobId)}/exercises/${encodeURIComponent(exerciseId)}/${action}`, { method: "POST", body: JSON.stringify(body) });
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
/** Error bodies recorded from the API (scripts/sync-fixtures.mjs), keyed by code. */
const ERRORS = errorsFixture as Record<string, { status: number; error: { code: string; retryable: boolean; message: string } }>;
const mockError = (code: string) => {
  const e = ERRORS[code];
  return new ApiError(e?.status ?? 400, code, e?.error.retryable ?? false, e?.error.message);
};

export type MockFailure = "none" | "retryable" | "fatal";
/** Where and how the simulated failures happen; recorded from the API with an injected provider fault. */
const FAILURES: Record<Exclude<MockFailure, "none">, { stage: string; code: string }> = {
  retryable: { stage: "drafts", code: "PROVIDER_TIMEOUT" },
  fatal: { stage: "drafts", code: "UNSUPPORTED_CLAIM" },
};

interface MockJob {
  id: string; topic: string; level?: JobLevel; vaultPath?: string; createdAt: string;
  /** ms epoch the (re)run started; 0 = already published */
  startedAt: number;
  fixture: string;
  fail?: { stage: string; code: string } | null;
  requireOutlineApproval?: boolean;
  requirePublishApproval?: boolean;
  approved?: boolean;
  publishApproved?: boolean;
  attempts?: QuizAttempt[];
  readSteps?: string[];
  runs?: ExerciseRun[];
}

export const DEMO_JOBS: MockJob[] = [
  { id: "demo-msa-beginner", topic: "msa", level: "beginner", createdAt: "2026-11-30T01:00:00.000Z", startedAt: 0, fixture: "msa-beginner", approved: true },
  { id: "demo-msa-backend", topic: "msa", level: "intermediate", vaultPath: "fixtures/vault-backend-student", createdAt: "2026-11-30T02:00:00.000Z", startedAt: 0, fixture: "msa-backend", approved: true },
];
const MOCK_KEY = "sb.mock.jobs.v5";
const STAGE_MS = 650;
const N_STAGES = PIPELINE_STAGES.length;
const stageIndex = (id: string) => PIPELINE_STAGES.findIndex((s) => s.id === id);
const OUTLINE_GATE = stageIndex("curriculum") + 1; // paused at curriculum, 3/7
const PUBLISH_GATE = stageIndex("publish"); // paused at assessments, 6/7
let failNext: MockFailure = "none";
export const setMockFailNext = (v: MockFailure) => { failNext = v; };
export const getMockFailNext = () => failNext;

const mockPacks = (packsFixture as unknown[]).map(normPack).filter((p): p is Pack => p !== null);
const normalizeTopic = (topic: string) => topic.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
const known = (topic: string) => mockPacks.some((p) => p.topics.some((alias) => normalizeTopic(alias) === normalizeTopic(topic)));
const delay = (ms = 120) => new Promise((r) => setTimeout(r, ms));
const utf8 = (v: string) => new TextEncoder().encode(v).length;
/** Mirrors the server's submission rules (docs/api/local-api.md "Send an exercise submission"). */
function validSubmission(b: ExerciseSubmission): boolean {
  if (!Array.isArray(b.files) || b.files.length < 1 || b.files.length > 8) return false;
  const badPath = (p: string) => !p || p.length > 200 || p.startsWith("/") || /\\|^[A-Za-z]:|[\x00-\x1f\x7f]/.test(p) || p.split("/").some((x) => x === "" || x === "." || x === "..");
  if (b.files.some((f) => typeof f.path !== "string" || typeof f.content !== "string" || badPath(f.path) || utf8(f.content) > 8192)) return false;
  if (b.stdin !== undefined && (typeof b.stdin !== "string" || utf8(b.stdin) > 2048)) return false;
  return b.files.reduce((n, f) => n + utf8(f.content), 0) + utf8(b.stdin ?? "") <= 12288;
}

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
    if (!j) throw mockError("NOT_FOUND");
    return j;
  }
  private state(j: MockJob): Job {
    const done = j.startedAt === 0 ? N_STAGES : Math.min(N_STAGES, Math.floor((Date.now() - j.startedAt) / STAGE_MS));
    const meta = { id: j.id, topic: j.topic, ...(isJobLevel(j.level) ? { level: j.level } : {}), usesVault: Boolean(j.vaultPath), createdAt: j.createdAt };
    const gate = j.requireOutlineApproval && !j.approved ? OUTLINE_GATE : j.requirePublishApproval && !j.publishApproved ? PUBLISH_GATE : N_STAGES;
    const failAt = j.fail ? stageIndex(j.fail.stage) : -1;
    if (j.fail && failAt < gate && done >= failAt) {
      const e = ERRORS[j.fail.code]?.error;
      return { ...meta, status: "failed", stage: j.fail.stage, progress: failAt / N_STAGES,
        error: { code: j.fail.code, retryable: e?.retryable ?? false, message: e?.message ?? "" } };
    }
    if (done >= gate && gate < N_STAGES) {
      return gate === OUTLINE_GATE
        ? { ...meta, status: "awaiting_outline_approval", stage: "curriculum", progress: gate / N_STAGES }
        : { ...meta, status: "awaiting_publish_approval", stage: "assessments", progress: gate / N_STAGES };
    }
    if (done >= N_STAGES) return { ...meta, status: "done", stage: "publish", progress: 1 };
    if (j.startedAt > Date.now() - 300) return { ...meta, status: "queued", stage: null, progress: 0 };
    return { ...meta, status: "running", stage: PIPELINE_STAGES[done]!.id, progress: done / N_STAGES };
  }
  /** Outline once the curriculum checkpoint exists; learning actions require publication. */
  private ready(id: string, after: "curriculum" | "publish") {
    const j = this.find(id);
    const s = this.state(j);
    const at = s.status === "done" ? N_STAGES : s.stage ? stageIndex(s.stage) : -1;
    const ok = after === "publish" ? s.status === "done" : s.status === "awaiting_outline_approval" || at > stageIndex("curriculum");
    if (!ok) throw mockError("NOT_READY");
    return j;
  }
  private quiz(j: MockJob, quizId: string) {
    const quiz = normLesson(FIXTURES[j.fixture]!.lesson).chapters.flatMap((c) => c.steps).find((s) => s.type === "quiz" && s.quizId === quizId);
    return quiz && quiz.type === "quiz" ? quiz : null;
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
    if (!input.topic.trim()) throw mockError("INVALID_REQUEST");
    if (input.vaultPath && input.vaultPath !== "fixtures/vault-backend-student") throw mockError("VAULT_NOT_ALLOWED");
    if (!known(input.topic)) throw mockError("SOURCE_PACK_REQUIRED");
    const id = `mock-${Math.random().toString(36).slice(2, 10)}`;
    const fail = failNext === "none" ? null : FAILURES[failNext];
    failNext = "none";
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
    const s = this.state(j);
    if (s.status !== "failed" || !s.error?.retryable) throw mockError("NOT_RETRYABLE");
    // Same id and createdAt; valid checkpoints (up to the failed stage) are reused.
    this.write({ ...j, startedAt: Date.now() - STAGE_MS * stageIndex(s.stage ?? "request"), fail: null });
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
    this.write({ ...j, approved: true, startedAt: waiting ? Date.now() - STAGE_MS * OUTLINE_GATE : j.startedAt });
    return { ...normOutline(FIXTURES[j.fixture]!.outline), approved: true };
  }
  async approvePublish(jobId: string) {
    await delay();
    const j = this.find(jobId);
    if (j.requirePublishApproval && j.publishApproved) return { approved: true };
    if (!j.requirePublishApproval || this.state(j).status !== "awaiting_publish_approval") throw mockError("NOT_READY");
    this.write({ ...j, publishApproved: true, startedAt: Date.now() - STAGE_MS * PUBLISH_GATE });
    return { approved: true };
  }
  async getLesson(jobId: string) {
    await delay(80);
    let j: MockJob;
    try { j = this.ready(jobId, "publish"); } catch (e) { if (notReady(e)) return null; throw e; }
    return normLesson(FIXTURES[j.fixture]!.lesson);
  }
  async getDraft(jobId: string) {
    await delay(80);
    const job = this.find(jobId);
    const { status } = this.state(job);
    return status === "awaiting_publish_approval" || status === "done" ? normLesson(FIXTURES[job.fixture]!.lesson) : null;
  }
  /** Mirrors packages/core/src/service/progress.ts: baseline per concept, then every attempt's items. */
  private mastery(j: MockJob): ConceptProgress[] {
    const f = FIXTURES[j.fixture]!;
    const concepts = new Map(normProgress(f.baseline.mastery).map((c) => [c.conceptId, { ...c, level: c.baseline.level, answered: 0, correct: 0 }]));
    for (const a of j.attempts ?? []) {
      const quiz = this.quiz(j, a.quizId);
      if (!quiz) continue;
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
  async getProgress(jobId: string) {
    await delay(60);
    const job = this.ready(jobId, "publish");
    return { mastery: this.mastery(job), readSteps: job.readSteps ?? [], runs: job.runs ?? [] };
  }
  async markStepRead(jobId: string, stepId: string) {
    await delay(60);
    this.readNow(jobId, stepId);
  }
  markStepReadOnExit(jobId: string, stepId: string) {
    try { this.readNow(jobId, stepId); } catch { /* ignored like a failed keepalive request */ }
  }
  private readNow(jobId: string, stepId: string) {
    const job = this.ready(jobId, "publish");
    const ids = normLesson(FIXTURES[job.fixture]!.lesson).chapters.flatMap((c) => c.steps.map((s) => s.id));
    if (!ids.includes(stepId)) throw mockError("NOT_FOUND");
    const read = new Set(job.readSteps).add(stepId);
    this.write({ ...job, readSteps: ids.filter((id) => read.has(id)) });
  }
  async submitQuiz(jobId: string, quizId: string, answers: QuizAnswer[]) {
    await delay(160);
    const j = this.ready(jobId, "publish");
    const f = FIXTURES[j.fixture]!;
    const quiz = this.quiz(j, quizId);
    if (!quiz) throw mockError("QUIZ_NOT_FOUND");
    const sel = new Map(answers.map((a) => [a.itemId, a.selectedIndex]));
    if (sel.size !== answers.length || answers.length !== quiz.items.length) throw mockError("INVALID_ANSWERS");
    const results = quiz.items.map((it) => {
      const s = sel.get(it.id);
      if (s === undefined || s < 0 || s >= it.options.length) throw mockError("INVALID_ANSWERS");
      const k = f.key[it.id]!;
      return { itemId: it.id, selectedIndex: s, correctIndex: k.correctIndex, correct: s === k.correctIndex, rationale: k.rationale };
    });
    const score = results.filter((r) => r.correct).length;
    const attempt: QuizAttempt = {
      id: crypto.randomUUID(), quizId, submittedAt: new Date().toISOString(), score, total: results.length,
      answers: results.map(({ itemId, selectedIndex, correct }) => ({ itemId, selectedIndex, correct })),
    };
    const next = { ...j, attempts: [...(j.attempts ?? []), attempt] };
    this.write(next);
    return { quizId, score, total: results.length, results, mastery: this.mastery(next) };
  }
  async listQuizAttempts(jobId: string) {
    await delay(60);
    const j = this.ready(jobId, "publish");
    // Older localStorage records contain selections only.
    const key = FIXTURES[j.fixture]!.key;
    return (j.attempts ?? []).map((attempt) => ({
      ...attempt,
      answers: attempt.answers.map((a) => ({ ...a, correct: a.selectedIndex === key[a.itemId]?.correctIndex })),
    })).sort((a, b) => (a.submittedAt < b.submittedAt ? -1 : a.submittedAt > b.submittedAt ? 1 : a.id.localeCompare(b.id)));
  }
  async exercise(jobId: string, exerciseId: string, action: ExerciseAction, body: ExerciseSubmission): Promise<RunResponse> {
    await delay(200);
    const j = this.ready(jobId, "publish");
    if (!validSubmission(body)) throw mockError("INVALID_REQUEST");
    const ok = normLesson(FIXTURES[j.fixture]!.lesson).chapters.some((c) => c.steps.some((s) => s.type === "exercise" && s.exerciseId === exerciseId));
    if (!ok) throw mockError("EXERCISE_NOT_FOUND");
    this.write({ ...j, runs: [...(j.runs ?? []), { exerciseId, action, at: new Date().toISOString() }] });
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
