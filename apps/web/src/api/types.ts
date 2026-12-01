// View model = the local API v1 shapes (docs/api/local-api.md, S10c). HttpApi passes them
// through after light normalisation; MockApi serves recorded responses of the same shape.

export type MasteryLevel = "known" | "partial" | "unknown";

/** v1 evidence: path, concept and reason only. Never note excerpts. */
export interface Evidence { notePath: string; concept: string; reason: string }
export interface Mastery { level: MasteryLevel; confidence: number; evidence: Evidence[] }

export interface Pack { id: string; topics: string[]; concepts: { id: string; label: string; aliases: string[] }[] }

export type JobStatus = "queued" | "running" | "awaiting_outline_approval" | "awaiting_publish_approval" | "done" | "failed";
export type JobLevel = "beginner" | "intermediate" | "advanced";
export interface JobError { code: string; retryable: boolean; message: string }
export interface Job {
  id: string; status: JobStatus; topic: string; level?: JobLevel; usesVault: boolean; createdAt: string;
  stage: string | null; progress: number; error?: JobError | null;
}
export type JobSummary = Job;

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
export interface ExerciseSpec {
  id: string; chapterId: string; title: string; problem: string; language: string;
  deliverable: { kind: string; entry: string; functionName?: string } | null;
  starterFiles: { path: string; content: string }[];
  publicExamples: { id: string; input: string; expected: string }[];
  criteria: { id: string; description: string; measure: string }[];
  conceptIds: string[];
  hiddenCaseCount: number | null;
}
export interface LessonSection {
  id: string; title: string; markdown: string; mastery: Mastery;
  references: { sourceId: string; title: string; url: string; locator: string; n: number }[];
}
export type LessonStep =
  | { type: "content"; id: string; markdown: string; sections: LessonSection[] }
  | { type: "quiz"; id: string; quizId: string; items: QuizItem[] }
  | { type: "exercise"; id: string; exerciseId: string; spec: ExerciseSpec };
export interface LessonChapter { id: string; title: string; steps: LessonStep[] }
export interface Lesson { chapters: LessonChapter[] }

/* Quiz grading and progress */
export interface QuizAnswer { itemId: string; selectedIndex: number }
export interface QuizItemResult { itemId: string; selectedIndex: number; correctIndex: number; correct: boolean; rationale: string }
export interface ConceptProgress { conceptId: string; baseline: Mastery; level: MasteryLevel; answered: number; correct: number }
export interface QuizGrade { quizId: string; score: number; total: number; results: QuizItemResult[]; mastery: ConceptProgress[] }

/** Raw body of POST /exercises/:id/run, shown as-is in the console. */
export interface RunResponse { httpStatus: number; body: Record<string, unknown> }
export interface ExerciseRunInput { files: { path: string; content: string }[]; stdin?: string }

export type ApiMode = "mock" | "http";

export interface StudyApi {
  readonly mode: ApiMode;
  health(): Promise<{ ok: boolean; detail?: string }>;
  listPacks(): Promise<Pack[]>;
  listJobs(): Promise<JobSummary[]>;
  createJob(input: CreateJobInput): Promise<{ id: string; status: JobStatus }>;
  getJob(id: string): Promise<Job>;
  retryJob(id: string): Promise<{ id: string; status: JobStatus }>;
  /** null while the curriculum checkpoint does not exist (409 NOT_READY). */
  getOutline(jobId: string): Promise<Outline | null>;
  approveOutline(jobId: string): Promise<Outline>;
  approvePublish(jobId: string): Promise<{ approved: boolean }>;
  /** null until the job is done (409 NOT_READY). */
  getLesson(jobId: string): Promise<Lesson | null>;
  getProgress(jobId: string): Promise<ConceptProgress[]>;
  /** One answer per item, whole quiz at once. Each call is one stored attempt. */
  submitQuiz(jobId: string, quizId: string, answers: QuizAnswer[]): Promise<QuizGrade>;
  runExercise(jobId: string, exerciseId: string, input?: ExerciseRunInput): Promise<RunResponse>;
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
