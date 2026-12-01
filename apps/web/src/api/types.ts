// UI-side view model. The API client normalises both the mock fixtures (published
// bundle files) and the local HTTP API into these shapes.

export type MasteryLevel = "known" | "partial" | "unknown";

/** v1 evidence: path, concept and reason only. Never note excerpts. */
export interface Evidence {
  notePath: string;
  concept: string;
  reason: string;
}

export interface Mastery {
  level: MasteryLevel;
  confidence: number;
  evidence: Evidence[];
}

export interface Pack {
  id: string;
  version: number;
  title: string;
  topicAliases: string[];
  concepts: { id: string; title: string }[];
}

export type JobStatus = "queued" | "running" | "succeeded" | "failed";

export interface JobError {
  code: string;
  message: string;
  stage?: string | null;
  retryable?: boolean;
}

export interface Job {
  id: string;
  status: JobStatus;
  /** Current pipeline stage id (request, profile, curriculum, drafts, verification, assessments, publish). */
  stage: string | null;
  /** 0..1 */
  progress: number;
  topic: string;
  level?: string | null;
  vaultPath?: string | null;
  error?: JobError | null;
  createdAt?: string;
}

export interface CreateJobInput {
  topic: string;
  level?: string;
  vaultPath?: string;
  consent?: boolean;
}

export interface Section {
  id: string;
  title: string;
  conceptId: string;
  objectiveId: string;
  activity: string;
  mastery: Mastery;
  /** Markdown body for this section (heading removed). */
  markdown: string;
}

export interface QuizItem {
  id: string;
  question: string;
  options: string[];
  objectiveId: string;
  claimIds: string[];
  /** Present in published bundles; the HTTP API may strip it. */
  correctIndex?: number;
  rationale?: string;
}

export interface Quiz {
  /** quizId used in POST /api/jobs/:id/quiz/:quizId/answers. Bundles have no quiz id, so the chapter id is used. */
  id: string;
  chapterId: string;
  items: QuizItem[];
}

export interface QuizAnswer {
  itemId: string;
  selectedIndex: number;
}

export interface QuizItemResult {
  itemId: string;
  selectedIndex: number;
  correct: boolean;
  correctIndex?: number;
  rationale?: string;
}

export interface QuizResult {
  quizId: string;
  score: number;
  total: number;
  items: QuizItemResult[];
}

export interface PracticeExample {
  id: string;
  input: string;
  expected: string;
}

export interface Practice {
  id: string;
  chapterId: string;
  title: string;
  problem: string;
  deliverable: string;
  language: string;
  criteria: string[];
  conceptIds: string[];
  examples: PracticeExample[];
  starterFiles: { path: string; text: string }[];
  hiddenSet: { id: string; caseCount: number | null } | null;
  limits: { timeMs: number | null; memoryMb: number | null; network: boolean } | null;
  adapter: string | null;
}

export type RunKind = "run" | "test" | "submit";

/** Mirrors practice-spec v1 `RunResult`, plus where it came from. */
export interface RunResult {
  status: "not_implemented" | "queued" | "running" | "accepted" | "wrong_answer" | "compile_error" | "runtime_error" | "time_limit" | "memory_limit" | "output_limit" | "internal_error";
  cases?: { caseId: string; passed: boolean; timeMs?: number; memoryKb?: number; stdoutPreview?: string }[];
  message?: string;
  /** server = returned by the local API; client = synthesised because the API has no run endpoint yet. */
  source: "server" | "client";
  kind: RunKind;
}

export interface ItemGrade {
  itemId: string;
  correct: boolean;
  correctIndex?: number;
  rationale?: string;
}

export interface Chapter {
  id: string;
  title: string;
  conceptIds: string[];
  objectiveIds: string[];
  prerequisiteIds: string[];
  /** Markdown before the first section (context line), chapter title removed. */
  intro: string;
  /** References block markdown ("참고 자료"), if any. */
  references: string;
  sections: Section[];
  quiz: Quiz | null;
  practice: Practice | null;
}

export interface Source {
  id: string;
  title: string;
  url: string;
  locator: string;
}

export interface Textbook {
  id: string;
  jobId: string;
  title: string;
  topic: string;
  language: string;
  modules: { id: string; title: string; chapterIds: string[] }[];
  referencedNotes: { notePath: string; concepts: string[] }[];
  chapters: Chapter[];
  sources: Source[];
}

export interface LibraryEntry {
  jobId: string;
  title: string;
  topic: string;
  subtitle: string;
  status: JobStatus;
  personalized: boolean;
  level?: string;
}

export type ApiMode = "mock" | "http";

export interface StudyApi {
  readonly mode: ApiMode;
  health(): Promise<{ ok: boolean; detail?: string }>;
  listPacks(): Promise<Pack[]>;
  createJob(input: CreateJobInput): Promise<{ id: string; status: JobStatus }>;
  getJob(id: string): Promise<Job>;
  /** Resolves null while the textbook is not ready (HTTP 409). */
  getTextbook(jobId: string): Promise<Textbook | null>;
  submitQuiz(jobId: string, quizId: string, answers: QuizAnswer[]): Promise<QuizResult>;
  /** Grades one inline quiz item (see client.ts for how the HTTP mode does this with a whole-quiz endpoint). */
  gradeItem(jobId: string, quiz: Quiz, itemId: string, selectedIndex: number, selections: Record<string, number>): Promise<ItemGrade>;
  runPractice(jobId: string, practiceId: string, files: { path: string; text: string }[], kind: RunKind): Promise<RunResult>;
  listLibrary(): Promise<LibraryEntry[]>;
}

export const PIPELINE_STAGES: { id: string; label: string; detail: string }[] = [
  { id: "request", label: "요청 확인", detail: "주제와 팩, 생성 한도를 확인합니다." },
  { id: "profile", label: "지식 수준 반영", detail: "볼트의 마크다운·태그·링크로 개념별 숙련도를 계산합니다." },
  { id: "curriculum", label: "목차 생성", detail: "숙련도를 합쳐 챕터와 섹션을 고릅니다." },
  { id: "drafts", label: "챕터 작성", detail: "챕터마다 설명 블록을 작성합니다." },
  { id: "verification", label: "인용 검증", detail: "모든 주장을 검토된 출처 팩과 대조합니다." },
  { id: "assessments", label: "퀴즈·실습 생성", detail: "챕터별 퀴즈와 실습 스펙을 만듭니다." },
  { id: "publish", label: "학습서 발행", detail: "검증된 묶음을 발행합니다." },
];
