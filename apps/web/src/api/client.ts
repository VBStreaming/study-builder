/**
 * Single API client for the GUI.
 *
 * - `HttpApi` talks to the local API (default http://127.0.0.1:4317, reached through the
 *   Vite dev proxy at /api).
 * - `MockApi` serves the synthetic demo bundles in src/mock/fixtures and simulates job
 *   stages, progress, failure and retry in the browser.
 *
 * Mode selection (first match wins):
 *   1. URL query `?api=mock|http`
 *   2. `VITE_API_MODE=mock|http|auto` (default auto)
 *   3. auto: GET /api/health answers 2xx within 1.5s -> http, otherwise mock.
 */
import {
  PIPELINE_STAGES,
  type ApiMode,
  type Chapter,
  type CreateJobInput,
  type Evidence,
  type ItemGrade,
  type RunKind,
  type Job,
  type JobStatus,
  type LibraryEntry,
  type Mastery,
  type MasteryLevel,
  type Pack,
  type Practice,
  type Quiz,
  type QuizAnswer,
  type QuizResult,
  type RunResult,
  type Section,
  type Source,
  type StudyApi,
  type Textbook,
} from "./types";

/* ------------------------------------------------------------------ */
/* Normalisers (bundle files / API payloads -> view model)             */
/* ------------------------------------------------------------------ */

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown, d = ""): string => (typeof v === "string" ? v : d);
const num = (v: unknown, d = 0): number => (typeof v === "number" && Number.isFinite(v) ? v : d);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strs = (v: unknown): string[] => arr(v).filter((x): x is string => typeof x === "string");

function normMastery(v: unknown): Mastery {
  const m = isObj(v) ? v : {};
  const raw = str(m.level, str(m.state, "unknown"));
  const level: MasteryLevel =
    raw === "known" ? "known" : raw === "partial" || raw === "review" ? "partial" : "unknown";
  const evidence: Evidence[] = arr(m.evidence).filter(isObj).map((e) => ({
    // v1: path / concept / reason only. Any excerpt-like field is deliberately dropped.
    notePath: str(e.notePath, str(e.path)),
    concept: str(e.concept, str(e.conceptId)),
    reason: str(e.reason),
  }));
  return { level, confidence: num(m.confidence, num(m.score)), evidence };
}

/** Splits a rendered chapter into intro, per-section bodies and the references block. */
export function splitChapterMarkdown(md: string, sectionIds: string[]) {
  const text = md.replace(/\r\n/g, "\n");
  const anchor = (id: string) => `<a id="${id}"></a>`;
  const positions = sectionIds
    .map((id) => ({ id, at: text.indexOf(anchor(id)) }))
    .filter((p) => p.at >= 0)
    .sort((a, b) => a.at - b.at);
  const refAt = text.search(/^## 참고 자료\s*$/m);
  const end = refAt >= 0 ? refAt : text.length;
  const introRaw = text.slice(0, positions[0]?.at ?? end);
  const intro = introRaw.replace(/^# .*\n?/m, "").trim();
  const bodies: Record<string, string> = {};
  positions.forEach((p, i) => {
    const stop = positions[i + 1]?.at ?? end;
    bodies[p.id] = text
      .slice(p.at + anchor(p.id).length, stop)
      .replace(/^\s*## .*\n?/, "")
      .trim();
  });
  const references = refAt >= 0 ? text.slice(refAt).replace(/^## 참고 자료\s*\n?/, "").trim() : "";
  return { intro, bodies, references };
}

function normPractice(v: unknown, chapterId: string): Practice | null {
  if (!isObj(v)) return null;
  // Published bundles (provisional adapter) use `examples` / `hiddenSetId`; the
  // practice-spec.v1 schema uses `publicExamples` / `hiddenSet`. Accept both.
  const examples = arr(v.publicExamples ?? v.examples).filter(isObj).map((e, i) => ({
    id: str(e.id, `example-${i + 1}`),
    input: typeof e.input === "string" ? e.input : JSON.stringify(e.input ?? e.stdin ?? ""),
    expected: typeof e.expected === "string" ? e.expected : JSON.stringify(e.expected ?? e.stdout ?? ""),
  }));
  const hs = isObj(v.hiddenSet) ? v.hiddenSet : null;
  const hiddenId = hs ? str(hs.id) : str(v.hiddenSetId);
  const files = arr(v.starterFiles).filter(isObj).map((f) => ({
    path: str(f.path, str(f.relPath, "main")),
    text: str(f.text, str(f.content)),
  }));
  return {
    id: str(v.id, `practice-${chapterId}`),
    chapterId: str(v.chapterId, chapterId),
    title: str(v.title),
    problem: str(v.problem),
    deliverable: isObj(v.deliverable)
      ? `${str(v.deliverable.entry, "시작 파일")}${str(v.deliverable.functionName) ? `의 ${str(v.deliverable.functionName)} 함수` : ""}를 완성하세요.`
      : str(v.deliverable),
    limits: isObj(v.limits) ? { timeMs: num(v.limits.timeMs) || null, memoryMb: num(v.limits.memoryMb) || null, network: v.limits.network === true } : null,
    language: str(v.language, isObj(v.runtime) ? str(v.runtime.language) : "text"),
    // bundle: string[]; practice-spec v1 / local API: [{id, description, measure}]
    criteria: arr(v.criteria).map((c) => (typeof c === "string" ? c : isObj(c) ? str(c.description, str(c.text)) : "")).filter(Boolean),
    conceptIds: strs(v.conceptIds),
    examples,
    starterFiles: files,
    hiddenSet: hiddenId ? { id: hiddenId, caseCount: hs && typeof hs.caseCount === "number" ? hs.caseCount : typeof v.hiddenCaseCount === "number" ? v.hiddenCaseCount : null } : null,
    adapter: isObj(v.adapter) ? `${str(v.adapter.id)}@${num(v.adapter.version, 1)}` : null,
  };
}

function normQuiz(v: unknown, chapterId: string): Quiz | null {
  if (!isObj(v)) return null;
  return {
    id: str(v.id, str(v.quizId, str(v.chapterId, chapterId))),
    chapterId: str(v.chapterId, chapterId),
    items: arr(v.items).filter(isObj).map((it, i) => ({
      id: str(it.id, `${chapterId}-quiz-${i + 1}`),
      question: str(it.question, str(it.prompt)),
      options: strs(it.options ?? it.choices),
      objectiveId: str(it.objectiveId),
      claimIds: strs(it.claimIds),
      correctIndex: typeof it.correctIndex === "number" ? it.correctIndex : undefined,
      rationale: typeof it.rationale === "string" ? it.rationale : undefined,
    })),
  };
}

/** Lookup function: resolves bundle-relative paths (e.g. "chapters/chapter-1.md"). */
type FileLookup = (path: string, kind: "markdown" | "quiz" | "exercise", chapterId: string) => unknown;

function textbookFromManifest(jobId: string, manifest: Json, sourcesFile: unknown, lookup: FileLookup): Textbook {
  const chapters: Chapter[] = arr(manifest.chapters).filter(isObj).map((c) => {
    const id = str(c.id);
    const secRaw = arr(c.sections).filter(isObj);
    const mdRef = isObj(c.markdown) ? str(c.markdown.path) : "";
    const md = typeof c.markdown === "string" ? c.markdown : str(lookup(mdRef, "markdown", id));
    const split = splitChapterMarkdown(md, secRaw.map((s) => str(s.id)));
    const sections: Section[] = secRaw.map((s) => ({
      id: str(s.id),
      title: str(s.title),
      conceptId: str(s.conceptId),
      objectiveId: str(s.objectiveId),
      activity: str(s.activity),
      mastery: normMastery(s.mastery),
      markdown: typeof s.markdown === "string" ? s.markdown : split.bodies[str(s.id)] ?? "",
    }));
    const quizRef = isObj(c.quiz) && typeof c.quiz.path === "string" ? lookup(c.quiz.path, "quiz", id) : c.quiz;
    const exRef = isObj(c.exercise) && typeof c.exercise.path === "string" ? lookup(c.exercise.path, "exercise", id) : c.exercise ?? c.practice;
    return {
      id,
      title: str(c.title),
      conceptIds: strs(c.conceptIds),
      objectiveIds: strs(c.objectiveIds),
      prerequisiteIds: strs(c.prerequisiteIds),
      intro: split.intro,
      references: split.references,
      sections,
      quiz: normQuiz(quizRef, id),
      practice: normPractice(exRef, id),
    };
  });
  const sources: Source[] = arr(isObj(sourcesFile) ? sourcesFile.sources : sourcesFile).filter(isObj).map((s) => ({
    id: str(s.id), title: str(s.title), url: str(s.url), locator: str(s.locator),
  }));
  return {
    id: str(manifest.id),
    jobId,
    title: str(manifest.title),
    topic: str(manifest.topic),
    language: str(manifest.language, "ko"),
    modules: arr(manifest.modules).filter(isObj).map((m) => ({ id: str(m.id), title: str(m.title), chapterIds: strs(m.chapterIds) })),
    referencedNotes: arr(manifest.referencedNotes).filter(isObj).map((n) => ({ notePath: str(n.notePath), concepts: strs(n.concepts) })),
    chapters,
    sources,
  };
}

/**
 * Accepts the shapes we expect from GET /api/jobs/:id/textbook:
 *   { manifest, files: { "<bundle path>": content } }
 *   { manifest, chapters: { "<chapterId|path>": markdown }, quizzes: {...}, exercises: {...}, sources }
 *   { textbook: <either of the above> }
 *   <manifest with inline markdown / quiz / exercise objects>
 */
export function textbookFromApi(jobId: string, body: unknown): Textbook {
  let b: Json = isObj(body) ? body : {};
  if (isObj(b.textbook)) b = b.textbook;
  const manifest = isObj(b.manifest) ? b.manifest : b;
  const files = isObj(b.files) ? b.files : {};
  const pick = (bag: unknown, path: string, chapterId: string) => {
    if (isObj(bag)) return bag[path] ?? bag[chapterId];
    return arr(bag).filter(isObj).find((x) => x.chapterId === chapterId || x.id === chapterId);
  };
  const lookup: FileLookup = (path, kind, chapterId) => {
    let v: unknown = files[path];
    if (v === undefined) {
      const bag = kind === "markdown" ? (isObj(b.manifest) ? b.chapters : b.markdown) : kind === "quiz" ? b.quizzes : b.exercises ?? b.practice;
      v = pick(bag, path, chapterId);
      if (kind === "markdown" && isObj(v)) v = v.markdown ?? v.text;
    }
    return typeof v === "string" && kind !== "markdown" ? safeJson(v) : v;
  };
  const sources = b.sources ?? files["sources.json"];
  return textbookFromManifest(jobId, manifest, typeof sources === "string" ? safeJson(sources) : sources, lookup);
}

function safeJson(s: string): unknown {
  try { return JSON.parse(s); } catch { return undefined; }
}

function normStatus(v: unknown): JobStatus {
  const s = str(v).toLowerCase();
  if (["queued", "pending", "waiting"].includes(s)) return "queued";
  if (["succeeded", "success", "completed", "complete", "done", "published"].includes(s)) return "succeeded";
  if (["failed", "error", "errored", "cancelled", "canceled"].includes(s)) return "failed";
  return "running";
}

export function jobFromApi(body: unknown, fallbackId = ""): Job {
  const j = isObj(body) && isObj(body.job) ? body.job : isObj(body) ? body : {};
  const status = normStatus(j.status);
  let progress = num(j.progress, status === "succeeded" ? 1 : 0);
  if (progress > 1) progress = progress / 100;
  const err = j.error;
  return {
    id: str(j.id, fallbackId),
    status,
    stage: typeof j.stage === "string" ? j.stage : null,
    progress: Math.max(0, Math.min(1, progress)),
    topic: str(j.topic, isObj(j.request) ? str(j.request.topic) : ""),
    level: typeof j.level === "string" ? j.level : null,
    vaultPath: typeof j.vaultPath === "string" ? j.vaultPath : null,
    error: err == null ? null : isObj(err)
      ? { code: str(err.code, "ERROR"), message: str(err.message, errorMessage(str(err.code))), stage: typeof err.stage === "string" ? err.stage : null, retryable: typeof err.retryable === "boolean" ? err.retryable : undefined }
      : { code: "ERROR", message: String(err) },
    createdAt: typeof j.createdAt === "string" ? j.createdAt : undefined,
  };
}

const ERROR_TEXT: Record<string, string> = {
  NOT_READY: "학습서가 아직 준비되지 않았습니다.",
  INVALID_ANSWERS: "답안 형식이 올바르지 않습니다.",
  INTERNAL_ERROR: "서버 내부 오류가 발생했습니다.",
  UNKNOWN_TOPIC: "이 주제에 맞는 검토된 주제 팩이 없습니다.",
  SOURCE_PACK_REQUIRED: "이 주제에 맞는 검토된 주제 팩이 없습니다. 지금은 MSA 팩만 있습니다.",
  INVALID_REQUEST: "요청 형식이 올바르지 않습니다. 볼트 경로나 수준 값을 확인해 주세요.",
  FORBIDDEN_ORIGIN: "로컬 API가 이 주소의 요청을 거부했습니다.",
};
/** The local API sends `{code, retryable}` without a message; map known codes to Korean text. */
export function errorMessage(code: string): string {
  return ERROR_TEXT[code] ?? `생성이 멈췄습니다 (${code || "ERROR"}).`;
}

function quizResultFromApi(quizId: string, answers: QuizAnswer[], body: unknown): QuizResult {
  const b = isObj(body) ? body : {};
  const items = arr(b.items ?? b.results).filter(isObj).map((r) => {
    const itemId = str(r.itemId, str(r.id));
    return {
      itemId,
      selectedIndex: num(r.selectedIndex, answers.find((a) => a.itemId === itemId)?.selectedIndex ?? -1),
      correct: r.correct === true,
      correctIndex: typeof r.correctIndex === "number" ? r.correctIndex : undefined,
      rationale: typeof r.rationale === "string" ? r.rationale : undefined,
    };
  });
  return {
    quizId: str(b.quizId, quizId),
    score: num(b.score, num(b.correct, items.filter((i) => i.correct).length)),
    total: num(b.total, items.length || answers.length),
    items,
  };
}

/** Local grading used by the mock (and as an offline fallback when the bundle carries answers). */
export function gradeLocally(quiz: Quiz, answers: QuizAnswer[]): QuizResult {
  const items = quiz.items.map((it) => {
    const selectedIndex = answers.find((a) => a.itemId === it.id)?.selectedIndex ?? -1;
    return { itemId: it.id, selectedIndex, correct: selectedIndex === it.correctIndex, correctIndex: it.correctIndex, rationale: it.rationale };
  });
  return { quizId: quiz.id, score: items.filter((i) => i.correct).length, total: items.length, items };
}

function normPack(v: unknown): Pack | null {
  if (!isObj(v)) return null;
  const aliases = strs(v.topicAliases ?? v.topics ?? v.aliases);
  return {
    id: str(v.id),
    version: num(v.version, 1),
    title: str(v.title, aliases[0] ?? str(v.id)),
    topicAliases: aliases,
    concepts: arr(v.concepts).filter(isObj).map((c) => ({ id: str(c.id), title: str(c.title, str(c.label, str(c.id))) })),
  };
}

const RUN_STATUSES = ["not_implemented", "queued", "running", "accepted", "wrong_answer", "compile_error", "runtime_error", "time_limit", "memory_limit", "output_limit", "internal_error"] as const;
function runResultFromApi(body: unknown, kind: RunKind, source: "server" | "client"): RunResult {
  const b = isObj(body) && isObj(body.result) ? body.result : isObj(body) ? body : {};
  const st = str(b.status);
  return {
    status: (RUN_STATUSES as readonly string[]).includes(st) ? (st as RunResult["status"]) : "internal_error",
    cases: arr(b.cases).filter(isObj).map((c) => ({ caseId: str(c.caseId), passed: c.passed === true, timeMs: typeof c.timeMs === "number" ? c.timeMs : undefined, stdoutPreview: typeof c.stdoutPreview === "string" ? c.stdoutPreview : undefined })),
    message: typeof b.message === "string" ? b.message : undefined,
    source, kind,
  };
}
export function clientNotImplemented(kind: RunKind): RunResult {
  return { status: "not_implemented", message: "runner not connected", source: "client", kind };
}

/* ------------------------------------------------------------------ */
/* HTTP implementation                                                 */
/* ------------------------------------------------------------------ */

const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined)?.replace(/\/$/, "") ?? "";

class HttpError extends Error {
  constructor(readonly status: number, readonly body: unknown) {
    const e = isObj(body) && isObj(body.error) ? body.error : null;
    super(e ? str(e.message, `${errorMessage(str(e.code))} (HTTP ${status} ${str(e.code)})`) : `HTTP ${status}`);
  }
}

async function http(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<unknown> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), init?.timeoutMs ?? 10000);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      signal: ctl.signal,
      headers: { accept: "application/json", ...(init?.body ? { "content-type": "application/json" } : {}), ...init?.headers },
    });
    const text = await res.text();
    const body = text ? safeJson(text) ?? text : null;
    if (!res.ok) throw new HttpError(res.status, body);
    return body;
  } finally {
    clearTimeout(t);
  }
}

const HTTP_JOBS_KEY = "sb.http.jobs";

function rememberJob(key: string, entry: { id: string; topic: string; createdAt: string }) {
  const list = readList<{ id: string; topic: string; createdAt: string }>(key).filter((j) => j.id !== entry.id);
  list.unshift(entry);
  localStorage.setItem(key, JSON.stringify(list.slice(0, 30)));
}
function readList<T>(key: string): T[] {
  try { const v = JSON.parse(localStorage.getItem(key) ?? "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}

class HttpApi implements StudyApi {
  readonly mode = "http" as const;
  private quizCache = new Map<string, Quiz>();

  async health() {
    try { await http("/api/health", { timeoutMs: 1500 }); return { ok: true }; } catch (e) { return { ok: false, detail: String(e) }; }
  }
  async listPacks() {
    const body = await http("/api/packs");
    const list = isObj(body) ? body.packs : body;
    return arr(list).map(normPack).filter((p): p is Pack => p !== null);
  }
  async createJob(input: CreateJobInput) {
    const body = await http("/api/jobs", { method: "POST", body: JSON.stringify(input) });
    const job = jobFromApi(body);
    rememberJob(HTTP_JOBS_KEY, { id: job.id, topic: input.topic, createdAt: new Date().toISOString() });
    return { id: job.id, status: job.status };
  }
  async getJob(id: string) {
    return jobFromApi(await http(`/api/jobs/${encodeURIComponent(id)}`), id);
  }
  async getTextbook(jobId: string) {
    try {
      const tb = textbookFromApi(jobId, await http(`/api/jobs/${encodeURIComponent(jobId)}/textbook`));
      tb.chapters.forEach((c) => c.quiz && this.quizCache.set(`${jobId}/${c.quiz.id}`, c.quiz));
      return tb;
    } catch (e) {
      if (e instanceof HttpError && e.status === 409) return null;
      throw e;
    }
  }
  async submitQuiz(jobId: string, quizId: string, answers: QuizAnswer[]) {
    const body = await http(`/api/jobs/${encodeURIComponent(jobId)}/quiz/${encodeURIComponent(quizId)}/answers`, {
      method: "POST",
      body: JSON.stringify({ answers }),
    });
    const result = quizResultFromApi(quizId, answers, body);
    // Fill rationale/correctIndex from the textbook copy when the server omits them.
    const quiz = this.quizCache.get(`${jobId}/${quizId}`);
    if (quiz) for (const r of result.items) {
      const it = quiz.items.find((i) => i.id === r.itemId);
      r.correctIndex ??= it?.correctIndex;
      r.rationale ??= it?.rationale;
    }
    return result;
  }
  private gradeCache = new Map<string, ItemGrade>();
  /**
   * The API grades a whole quiz (exactly one answer per item). Inline steps need one item at a time:
   *  1. answer already known from an earlier grade -> grade locally;
   *  2. else try a partial POST with only this item (accepted once S10c allows partial answers);
   *  3. else (400 INVALID_ANSWERS) send one whole-quiz probe: this item's choice plus the learner's other
   *     choices, unanswered items as 0. The response carries every item's correctIndex, which is cached so
   *     each quiz is probed at most once. Stateless today; if S10c stores results, the probe must not be stored
   *     (see README).
   */
  async gradeItem(jobId: string, quiz: Quiz, itemId: string, selectedIndex: number, selections: Record<string, number>): Promise<ItemGrade> {
    const key = (id: string) => `${jobId}/${quiz.id}/${id}`;
    const hit = this.gradeCache.get(key(itemId));
    if (hit?.correctIndex !== undefined) return { ...hit, correct: hit.correctIndex === selectedIndex };
    const path = `/api/jobs/${encodeURIComponent(jobId)}/quiz/${encodeURIComponent(quiz.id)}/answers`;
    let body: unknown;
    try {
      body = await http(path, { method: "POST", body: JSON.stringify({ answers: [{ itemId, selectedIndex }] }) });
    } catch (e) {
      if (!(e instanceof HttpError && e.status === 400)) throw e;
      const answers = quiz.items.map((i) => ({ itemId: i.id, selectedIndex: i.id === itemId ? selectedIndex : selections[i.id] ?? 0 }));
      body = await http(path, { method: "POST", body: JSON.stringify({ answers, }) });
    }
    const res = quizResultFromApi(quiz.id, [{ itemId, selectedIndex }], body);
    for (const r of res.items) this.gradeCache.set(key(r.itemId), { itemId: r.itemId, correct: r.correct, correctIndex: r.correctIndex, rationale: r.rationale });
    const mine = res.items.find((r) => r.itemId === itemId);
    if (!mine) throw new Error("채점 결과에 이 문항이 없습니다.");
    return { itemId, correct: mine.correctIndex !== undefined ? mine.correctIndex === selectedIndex : mine.correct, correctIndex: mine.correctIndex, rationale: mine.rationale };
  }
  async runPractice(jobId: string, practiceId: string, files: { path: string; text: string }[], kind: RunKind): Promise<RunResult> {
    // S10c adds a run endpoint that answers not_implemented. Until it exists (404/405), show the same shape client-side.
    try {
      const body = await http(`/api/jobs/${encodeURIComponent(jobId)}/practice/${encodeURIComponent(practiceId)}/${kind}`, {
        method: "POST", body: JSON.stringify({ files: files.map((f) => ({ path: f.path, content: f.text })) }),
      });
      return runResultFromApi(body, kind, "server");
    } catch (e) {
      if (e instanceof HttpError && (e.status === 404 || e.status === 405)) return clientNotImplemented(kind);
      if (e instanceof HttpError && isObj(e.body) && isObj(e.body.error) && e.body.error.code === "NOT_IMPLEMENTED") return { ...clientNotImplemented(kind), source: "server" };
      throw e;
    }
  }
  async listLibrary(): Promise<LibraryEntry[]> {
    const list = readList<{ id: string; topic: string; createdAt: string }>(HTTP_JOBS_KEY);
    const out: LibraryEntry[] = [];
    for (const j of list) {
      try {
        const job = await this.getJob(j.id);
        out.push({ jobId: j.id, title: j.topic.toUpperCase(), topic: j.topic, subtitle: new Date(j.createdAt).toLocaleString("ko-KR"), status: job.status, personalized: Boolean(job.vaultPath), level: job.level ?? undefined });
      } catch { /* job no longer known to the server */ }
    }
    return out;
  }
}

/* ------------------------------------------------------------------ */
/* Mock implementation (synthetic fixtures + simulated jobs)           */
/* ------------------------------------------------------------------ */

const fixtureLoaders = import.meta.glob("../mock/fixtures/**/*.{json,md}", { query: "?raw", import: "default" }) as Record<string, () => Promise<string>>;

async function loadFixture(path: string): Promise<string> {
  const load = fixtureLoaders[`../mock/fixtures/${path}`];
  if (!load) throw new Error(`fixture missing: ${path}`);
  return load();
}

type FixtureName = "msa-beginner" | "msa-backend";

async function loadBundle(jobId: string, name: FixtureName): Promise<Textbook> {
  const manifest = JSON.parse(await loadFixture(`${name}/manifest.json`)) as Json;
  const sources = JSON.parse(await loadFixture(`${name}/sources.json`));
  const files: Record<string, unknown> = {};
  for (const c of arr(manifest.chapters).filter(isObj)) {
    for (const key of ["markdown", "quiz", "exercise"] as const) {
      const ref = c[key];
      if (isObj(ref) && typeof ref.path === "string") {
        const raw = await loadFixture(`${name}/${ref.path}`);
        files[ref.path] = key === "markdown" ? raw : JSON.parse(raw);
      }
    }
  }
  return textbookFromManifest(jobId, manifest, sources, (p) => files[p]);
}

interface MockJobRecord {
  id: string;
  topic: string;
  level?: string;
  vaultPath?: string;
  consent?: boolean;
  createdAt: number;
  fixture: FixtureName | null;
  failAt: string | null;
  failCode?: string;
  failMessage?: string;
}

const MOCK_JOBS_KEY = "sb.mock.jobs";
const STAGE_MS = Number(new URLSearchParams(location.search).get("stageMs") ?? 900);

export const DEMO_JOBS: { id: string; fixture: FixtureName; subtitle: string; personalized: boolean; level: string }[] = [
  { id: "demo-msa-beginner", fixture: "msa-beginner", subtitle: "볼트 없음 · 모든 섹션 새 내용", personalized: false, level: "beginner" },
  { id: "demo-msa-backend", fixture: "msa-backend", subtitle: "합성 볼트 연결 · 대출 서비스 맥락", personalized: true, level: "intermediate" },
];

let failNext = new URLSearchParams(location.search).get("mockFail") === "1";
/** Mock only: make the next created job fail at the verification stage. */
export function setMockFailNext(v: boolean) { failNext = v; }
export function getMockFailNext() { return failNext; }

class MockApi implements StudyApi {
  readonly mode = "mock" as const;
  private packs: Pack[] | null = null;
  private books = new Map<string, Promise<Textbook>>();

  private jobs(): MockJobRecord[] { return readList<MockJobRecord>(MOCK_JOBS_KEY); }
  private save(jobs: MockJobRecord[]) { localStorage.setItem(MOCK_JOBS_KEY, JSON.stringify(jobs.slice(0, 30))); }

  async health() { return { ok: true, detail: "mock" }; }
  async listPacks() {
    this.packs ??= arr(JSON.parse(await loadFixture("packs.json"))).map(normPack).filter((p): p is Pack => p !== null);
    return this.packs;
  }
  async createJob(input: CreateJobInput) {
    const topic = input.topic.trim();
    if (!topic) throw new Error("주제를 입력해 주세요.");
    if (input.vaultPath && !input.consent) throw new Error("볼트를 읽으려면 읽기 전용 동의가 필요합니다.");
    const packs = await this.listPacks();
    const t = topic.toLowerCase();
    const pack = packs.find((p) => p.id === t || p.topicAliases.some((a) => a.toLowerCase() === t));
    const rec: MockJobRecord = {
      id: `mock-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      topic, level: input.level, vaultPath: input.vaultPath, consent: input.consent,
      createdAt: Date.now(),
      fixture: pack ? (input.vaultPath ? "msa-backend" : "msa-beginner") : null,
      failAt: null,
    };
    if (!pack) Object.assign(rec, { failAt: "request", failCode: "SOURCE_PACK_REQUIRED", failMessage: `'${topic}'에 맞는 검토된 주제 팩이 없습니다. 지금은 MSA 팩만 있습니다.` });
    else if (failNext) Object.assign(rec, { failAt: "verification", failCode: "PROVIDER_TIMEOUT", failMessage: "응답 시간 초과" });
    failNext = false;
    this.save([rec, ...this.jobs()]);
    return { id: rec.id, status: "queued" as const };
  }
  async getJob(id: string): Promise<Job> {
    const demo = DEMO_JOBS.find((d) => d.id === id);
    if (demo) return { id, status: "succeeded", stage: "publish", progress: 1, topic: "MSA", level: demo.level, vaultPath: demo.personalized ? "fixtures/vault-backend-student" : null, error: null };
    const rec = this.jobs().find((j) => j.id === id);
    if (!rec) throw new Error("작업을 찾을 수 없습니다.");
    const elapsed = Date.now() - rec.createdAt - 400; // brief queued phase
    const base = { id, topic: rec.topic, level: rec.level ?? null, vaultPath: rec.vaultPath ?? null, createdAt: new Date(rec.createdAt).toISOString() };
    if (elapsed < 0) return { ...base, status: "queued", stage: null, progress: 0, error: null };
    const n = PIPELINE_STAGES.length;
    const idx = Math.floor(elapsed / STAGE_MS);
    const failIdx = rec.failAt ? PIPELINE_STAGES.findIndex((s) => s.id === rec.failAt) : -1;
    if (failIdx >= 0 && idx >= failIdx) {
      return { ...base, status: "failed", stage: rec.failAt, progress: failIdx / n + 0.04, error: { code: rec.failCode ?? "ERROR", message: rec.failMessage ?? "생성 실패", stage: rec.failAt } };
    }
    if (idx >= n) return { ...base, status: "succeeded", stage: "publish", progress: 1, error: null };
    return { ...base, status: "running", stage: PIPELINE_STAGES[idx]!.id, progress: Math.min(0.99, elapsed / (STAGE_MS * n)), error: null };
  }
  async getTextbook(jobId: string) {
    const job = await this.getJob(jobId);
    if (job.status !== "succeeded") return null; // mirrors HTTP 409
    const fixture = DEMO_JOBS.find((d) => d.id === jobId)?.fixture ?? this.jobs().find((j) => j.id === jobId)?.fixture;
    if (!fixture) return null;
    if (!this.books.has(jobId)) this.books.set(jobId, loadBundle(jobId, fixture));
    return this.books.get(jobId)!;
  }
  async submitQuiz(jobId: string, quizId: string, answers: QuizAnswer[]) {
    const tb = await this.getTextbook(jobId);
    const quiz = tb?.chapters.map((c) => c.quiz).find((q) => q?.id === quizId);
    if (!quiz) throw new Error("퀴즈를 찾을 수 없습니다.");
    await new Promise((r) => setTimeout(r, 250));
    return gradeLocally(quiz, answers);
  }
  async gradeItem(_jobId: string, quiz: Quiz, itemId: string, selectedIndex: number): Promise<ItemGrade> {
    await new Promise((r) => setTimeout(r, 150));
    const it = quiz.items.find((i) => i.id === itemId);
    if (!it) throw new Error("문항을 찾을 수 없습니다.");
    return { itemId, correct: it.correctIndex === selectedIndex, correctIndex: it.correctIndex, rationale: it.rationale };
  }
  async runPractice(_jobId: string, _practiceId: string, _files: { path: string; text: string }[], kind: RunKind): Promise<RunResult> {
    await new Promise((r) => setTimeout(r, 300));
    return clientNotImplemented(kind);
  }
  async listLibrary(): Promise<LibraryEntry[]> {
    const demos: LibraryEntry[] = DEMO_JOBS.map((d) => ({ jobId: d.id, title: "MSA", topic: "MSA", subtitle: d.subtitle, status: "succeeded", personalized: d.personalized, level: d.level }));
    const mine: LibraryEntry[] = [];
    for (const rec of this.jobs()) {
      const job = await this.getJob(rec.id);
      mine.push({ jobId: rec.id, title: rec.topic.toUpperCase(), topic: rec.topic, subtitle: rec.vaultPath ? "볼트 연결 · 목 작업" : "목 작업", status: job.status, personalized: Boolean(rec.vaultPath), level: rec.level });
    }
    return [...mine, ...demos];
  }
}

/* ------------------------------------------------------------------ */
/* Mode selection                                                      */
/* ------------------------------------------------------------------ */

export async function createApi(): Promise<StudyApi> {
  const q = new URLSearchParams(location.search).get("api");
  const env = (import.meta.env.VITE_API_MODE as string | undefined) ?? "auto";
  const wanted: ApiMode | "auto" = q === "mock" || q === "http" ? q : env === "mock" || env === "http" ? env : "auto";
  if (wanted === "mock") return new MockApi();
  const httpApi = new HttpApi();
  if (wanted === "http") return httpApi;
  return (await httpApi.health()).ok ? httpApi : new MockApi();
}
