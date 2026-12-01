// View model = the local API v1 shapes (docs/api/local-api.md). HttpApi passes them
// through after light normalisation; MockApi serves recorded responses of the same shape.

export type MasteryLevel = "known" | "partial" | "unknown";

/** v1 evidence: path, concept and reason only. Never note excerpts. */
export interface Evidence { notePath: string; concept: string; reason: string }
export interface Mastery { level: MasteryLevel; confidence: number; evidence: Evidence[] }

export interface Pack { id: string; topics: string[]; concepts: { id: string; label: string; aliases: string[] }[] }

export type JobStatus = "queued" | "running" | "awaiting_outline_approval" | "awaiting_publish_approval" | "done" | "failed";
export type JobLevel = "beginner" | "intermediate" | "advanced";
/** `message` is the server's short Korean text; `code` is the stable identifier. */
export interface JobError { code: string; retryable: boolean; message: string }
/** GET /api/jobs/:id and each entry of GET /api/jobs (same fields). `level` is omitted when unset. */
export interface Job {
  id: string; status: JobStatus; topic: string; level?: JobLevel; usesVault: boolean;
  /** ISO-8601 UTC; preserved by retry. */
  createdAt: string;
  /** null while queued. */
  stage: string | null;
  /** completed generation stages / 7 */
  progress: number;
  error?: JobError | null;
}

/** POST /api/jobs. HTTP defaults: requireOutlineApproval true, requirePublishApproval false (the GUI sends both true). */
export interface CreateJobInput {
  topic: string; level?: JobLevel; vaultPath?: string; consent?: boolean;
  requireOutlineApproval?: boolean; requirePublishApproval?: boolean;
}

/* Outline (GET /outline) */
export interface OutlineSection { id: string; title: string; conceptId: string; objectiveId: string; activity: string; mastery: Mastery }
export interface OutlineChapter { id: string; title: string; conceptIds: string[]; objectiveIds: string[]; prerequisiteIds: string[]; mastery: Mastery; sections: OutlineSection[] }
export interface Curriculum { title: string; topic: string; language: string; modules: { id: string; title: string; chapterIds: string[] }[]; chapters: OutlineChapter[] }
export interface Outline { curriculum: Curriculum; approved: boolean }

/* Lesson (GET /lesson) */
export interface QuizItem { id: string; question: string; options: string[]; objectiveId: string; claimIds: string[]; conceptIds: string[] }
/** Public exercise spec (`public-exercise.schema.json`, docs "Follow a lesson"). `hiddenSetId` is kept but never rendered. */
export interface ExerciseSpec {
  schemaVersion: string; id: string; chapterId: string; conceptIds: string[]; objectiveIds: string[];
  title: string; problem: string; language: string;
  deliverable: { kind: string; entry: string; functionName?: string } | null;
  adapter: { id: string; version: number } | null;
  runtime: { image: string; buildCommandId?: string } | null;
  limits: { timeMs: number; memoryMb: number; outputKb?: number; network?: false } | null;
  starterFiles: { path: string; content: string; editable?: boolean }[];
  publicExamples: { id: string; input: string; expected: string; compare?: string; conceptIds?: string[]; explanation?: string }[];
  criteria: { id: string; description: string; measure: string; threshold?: number; objectiveId?: string }[];
  masteryFeedback?: { onFailConceptState?: string; onPassConceptState?: string };
  hiddenSetId: string;
  hiddenCaseCount: number | null;
}
/** `n` is the chapter's 출처 number; each source appears once per section, in order of first citation. */
export interface Reference { sourceId: string; title: string; url: string; locator: string; n: number }
/** One section of the content step: its Markdown runs from its `##` heading through its activity. */
export interface LessonSection { id: string; title: string; markdown: string; mastery: Mastery; references: Reference[] }
export type LessonStep =
  | { type: "content"; id: string; markdown: string; sections: LessonSection[] }
  | { type: "quiz"; id: string; quizId: string; items: QuizItem[] }
  | { type: "exercise"; id: string; exerciseId: string; spec: ExerciseSpec };
export interface LessonChapter {
  id: string; title: string;
  /** Reader Markdown between the chapter title and its first section. May be empty. */
  intro: string;
  /** Known chapter links in the order they appear in the intro. */
  links?: { text: string; stepId: string }[];
  /** Reviewed outcomes in the outline chapter's objectiveIds order. */
  objectives?: { id: string; outcome: string }[];
  steps: LessonStep[];
}
export interface Lesson { chapters: LessonChapter[] }

/* Quiz grading and progress */
export interface QuizAnswer { itemId: string; selectedIndex: number }
export interface QuizItemResult { itemId: string; selectedIndex: number; correctIndex: number; correct: boolean; rationale: string }
export interface ConceptProgress { conceptId: string; baseline: Mastery; level: MasteryLevel; answered: number; correct: number }
export interface QuizGrade { quizId: string; score: number; total: number; results: QuizItemResult[]; mastery: ConceptProgress[] }
/** GET /quiz-attempts entry, oldest first. Answer keys and rationales stay on the grade response. */
export interface QuizAttempt { id: string; quizId: string; submittedAt: string; answers: (QuizAnswer & { correct: boolean })[]; score: number; total: number }

/** POST /exercises/:id/run|submit body: 1–8 relative files (8 KiB each), optional stdin (2 KiB). */
export interface ExerciseSubmission { files: { path: string; content: string }[]; stdin?: string }
export type ExerciseAction = "run" | "submit";
export interface ExerciseRun { exerciseId: string; action: ExerciseAction; at: string }
export interface LearningProgress { mastery: ConceptProgress[]; readSteps: string[]; runs: ExerciseRun[] }
/** Raw response of run/submit (currently 200 {"status":"not_implemented"}), shown as-is in the console. */
export interface RunResponse { httpStatus: number; body: Record<string, unknown> }

export type ApiMode = "mock" | "http";

export interface StudyApi {
  readonly mode: ApiMode;
  health(): Promise<{ ok: boolean; detail?: string }>;
  listPacks(): Promise<Pack[]>;
  listJobs(): Promise<Job[]>;
  createJob(input: CreateJobInput): Promise<{ id: string; status: JobStatus }>;
  getJob(id: string): Promise<Job>;
  retryJob(id: string): Promise<{ id: string; status: JobStatus }>;
  /** null while the curriculum checkpoint does not exist (409 NOT_READY). */
  getOutline(jobId: string): Promise<Outline | null>;
  approveOutline(jobId: string): Promise<Outline>;
  approvePublish(jobId: string): Promise<{ approved: boolean }>;
  /** null until the job is done (409 NOT_READY). */
  getLesson(jobId: string): Promise<Lesson | null>;
  /** Available during publish review and after publication. */
  getDraft(jobId: string): Promise<Lesson | null>;
  getProgress(jobId: string): Promise<LearningProgress>;
  markStepRead(jobId: string, stepId: string): Promise<void>;
  /** Fire-and-forget read for pagehide / hidden tabs (fetch keepalive); never throws. */
  markStepReadOnExit(jobId: string, stepId: string): void;
  /** One answer per item, whole quiz at once. Each call is one stored attempt. */
  submitQuiz(jobId: string, quizId: string, answers: QuizAnswer[]): Promise<QuizGrade>;
  /** Server-side attempt history (all quizzes of the job), oldest first. */
  listQuizAttempts(jobId: string): Promise<QuizAttempt[]>;
  /** POST /exercises/:id/run or /submit. A 200 body is returned as-is; 4xx throws ApiError. */
  exercise(jobId: string, exerciseId: string, action: ExerciseAction, body: ExerciseSubmission): Promise<RunResponse>;
}

export const PIPELINE_STAGES: { id: string; label: string }[] = [
  { id: "request", label: "요청 확인" },
  { id: "profile", label: "지식 수준 반영" },
  { id: "curriculum", label: "목차 생성" },
  { id: "drafts", label: "챕터 작성" },
  { id: "verification", label: "인용 검증" },
  { id: "assessments", label: "퀴즈·실습 생성" },
  { id: "publish", label: "학습서 발행" },
];
