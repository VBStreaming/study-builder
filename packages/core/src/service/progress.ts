import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import type { Quiz } from "../domain/assessment.js";
import { JobIdSchema } from "../domain/job.js";
import type { TextbookContent } from "../domain/job.js";
import {
  lessonStepIds, LocalApiProgressSchema, LocalApiQuizAnswersSchema, LocalApiQuizAttemptsSchema, LocalApiQuizGradeSchema,
} from "../domain/local-api.js";
import { IdSchema, SCHEMA_VERSION } from "../domain/wire.js";
import { CheckpointError } from "../pipeline/output-lease.js";
import { ensurePrivateDirectory, entry, hasPrivateDirectory, parseArtifact, readArtifact, writeArtifact } from "../pipeline/stage-files.js";
import { JobServiceError } from "./job-error.js";

const attemptSchema = LocalApiQuizAnswersSchema.extend({
  schemaVersion: z.literal(SCHEMA_VERSION), quizId: IdSchema, submittedAt: z.iso.datetime().optional(),
});
const eventIdSchema = z.uuidv4();
const runRecordSchema = LocalApiProgressSchema.shape.runs.element.extend({ schemaVersion: z.literal(SCHEMA_VERSION) });
export type ExerciseAction = z.infer<typeof runRecordSchema>["action"];
type Answers = z.infer<typeof LocalApiQuizAnswersSchema>["answers"];
type ConceptProgress = z.infer<typeof LocalApiProgressSchema>["mastery"][number];

function gradeItems(quiz: Quiz, answers: Answers) {
  const selections = new Map(answers.map(({ itemId, selectedIndex }) => [itemId, selectedIndex]));
  if (selections.size !== answers.length || answers.length !== quiz.items.length) return undefined;
  const results = [];
  for (const { id, options, correctIndex, rationale } of quiz.items) {
    const selectedIndex = selections.get(id);
    if (selectedIndex === undefined || selectedIndex >= options.length) return undefined;
    results.push({ itemId: id, selectedIndex, correctIndex, correct: selectedIndex === correctIndex, rationale });
  }
  return results;
}

function textbookBaseline(book: TextbookContent) {
  const concepts = new Map<string, ConceptProgress>();
  for (const { sections } of book.manifest.chapters) {
    for (const { conceptId, mastery: baseline } of sections) {
      if (!concepts.has(conceptId)) {
        concepts.set(conceptId, { conceptId, baseline, level: baseline.level, answered: 0, correct: 0 });
      }
    }
  }
  return concepts;
}

// The caller has already verified the job's OUT and its published textbook.
async function progressDirectory(out: string, jobId: string, kind: "quiz-attempts" | "exercise-runs" | "read-steps", create: boolean) {
  if (!JobIdSchema.safeParse(jobId).success) throw new JobServiceError("NOT_FOUND");
  const study = join(out, ".study");
  if (!await hasPrivateDirectory(study)) throw new CheckpointError("OUTPUT_NOT_OWNED");
  const root = join(study, kind);
  const directory = join(root, jobId);
  for (const path of [root, directory]) {
    if (create) await ensurePrivateDirectory(path);
    else if (!await hasPrivateDirectory(path)) return undefined;
  }
  return directory;
}

async function* storedEvents(directory: string, seen?: Set<string>) {
  const names = await readdir(directory).catch(() => { throw new CheckpointError("OUTPUT_IO"); });
  for (const name of names) {
    // Atomic writes may leave private temporary files after an interrupted process.
    if (name.endsWith(".tmp") || seen?.has(name)) continue;
    const id = name.slice(0, -5);
    if (!name.endsWith(".json") || !eventIdSchema.safeParse(id).success) {
      throw new CheckpointError("OUTPUT_IO");
    }
    const path = join(directory, name);
    const bytes = await readArtifact(path, 2048);
    seen?.add(name);
    yield { id, path, record: bytes && parseArtifact(bytes) };
  }
}

async function* validatedAttempts(directory: string, book: TextbookContent, seen?: Set<string>) {
  for await (const { id, path, record } of storedEvents(directory, seen)) {
    const attempt = attemptSchema.safeParse(record);
    if (!attempt.success) throw new CheckpointError("OUTPUT_IO");
    const quiz = book.quizzes.find(({ chapterId }) => chapterId === attempt.data.quizId);
    if (!quiz) throw new CheckpointError("OUTPUT_IO");
    const results = gradeItems(quiz, attempt.data.answers);
    if (!results) throw new CheckpointError("OUTPUT_IO");
    yield { id, path, quiz, results, attempt: attempt.data };
  }
}

async function collectProgress(
  directory: string, book: TextbookContent, concepts: Map<string, ConceptProgress>, seen?: Set<string>,
) {
  for await (const { quiz, results } of validatedAttempts(directory, book, seen)) {
    for (const [index, { correct }] of results.entries()) {
      for (const conceptId of quiz.items[index].conceptIds) {
        const concept = concepts.get(conceptId);
        if (!concept) throw new CheckpointError("OUTPUT_IO");
        concept.answered++;
        if (correct) concept.correct++;
        concept.level = concept.correct === 0 ? "unknown" : concept.correct === concept.answered ? "known" : "partial";
      }
    }
  }
}

export async function readLearningProgress(out: string, jobId: string, book: TextbookContent) {
  const concepts = textbookBaseline(book);
  const directory = await progressDirectory(out, jobId, "quiz-attempts", false);
  if (directory) await collectProgress(directory, book, concepts);
  const readSteps = [];
  const marks = await progressDirectory(out, jobId, "read-steps", false);
  if (marks) {
    for (const stepId of bookStepIds(book)) {
      if (await hasReadMark(marks, stepId)) readSteps.push(stepId);
    }
  }
  const runs = [];
  const events = await progressDirectory(out, jobId, "exercise-runs", false);
  if (events) {
    for await (const { id, record } of storedEvents(events)) {
      const run = runRecordSchema.safeParse(record);
      if (!run.success || !book.exercises.some(({ id }) => id === run.data.exerciseId)) throw new CheckpointError("OUTPUT_IO");
      const { exerciseId, action, at } = run.data;
      runs.push({ id, exerciseId, action, at });
    }
    runs.sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.id.localeCompare(b.id));
  }
  return LocalApiProgressSchema.parse({ mastery: [...concepts.values()], readSteps, runs: runs.map(({ id, ...run }) => run) });
}

function bookStepIds(book: TextbookContent) {
  return book.chapters.flatMap(({ id }) => Object.values(lessonStepIds(id)));
}

function readMark(directory: string, stepId: string) {
  return join(directory, stepId.replace("/", ".") + ".read");
}

async function hasReadMark(directory: string, stepId: string) {
  const path = readMark(directory, stepId);
  if (!await entry(path)) return false;
  if (await readArtifact(path, 0) === undefined) throw new CheckpointError("OUTPUT_IO");
  return true;
}

export async function recordStepRead(out: string, jobId: string, book: TextbookContent, stepId: string) {
  if (!bookStepIds(book).includes(stepId)) throw new JobServiceError("NOT_FOUND");
  const directory = (await progressDirectory(out, jobId, "read-steps", true))!;
  if (!await hasReadMark(directory, stepId)) await writeArtifact(readMark(directory, stepId), Buffer.alloc(0));
  return { stepId, read: true as const };
}

export async function recordExerciseAction(out: string, jobId: string, exerciseId: string, action: ExerciseAction) {
  const directory = (await progressDirectory(out, jobId, "exercise-runs", true))!;
  const event = runRecordSchema.parse({ schemaVersion: SCHEMA_VERSION, exerciseId, action, at: new Date().toISOString() });
  await writeArtifact(join(directory, `${randomUUID()}.json`), Buffer.from(JSON.stringify(event) + "\n"));
}

export async function readQuizAttempts(out: string, jobId: string, book: TextbookContent) {
  const directory = await progressDirectory(out, jobId, "quiz-attempts", false);
  const attempts: z.infer<typeof LocalApiQuizAttemptsSchema>["attempts"] = [];
  if (directory) {
    for await (const { id, path, results, attempt } of validatedAttempts(directory, book)) {
      // Older stores recorded the commit time only as the attempt file's mtime.
      const submittedAt = attempt.submittedAt ?? (await entry(path))?.mtime.toISOString();
      if (!submittedAt) throw new CheckpointError("OUTPUT_IO");
      const correctness = new Map(results.map(({ itemId, correct }) => [itemId, correct]));
      attempts.push({
        id, quizId: attempt.quizId, submittedAt,
        answers: attempt.answers.map((answer) => ({ ...answer, correct: correctness.get(answer.itemId)! })),
        score: results.filter(({ correct }) => correct).length, total: results.length,
      });
    }
  }
  attempts.sort((a, b) => Date.parse(a.submittedAt) - Date.parse(b.submittedAt) || a.id.localeCompare(b.id));
  return LocalApiQuizAttemptsSchema.parse({ attempts });
}

export async function recordQuizAttempt(out: string, jobId: string, book: TextbookContent, quizId: string, input: unknown) {
  const quiz = book.quizzes.find(({ chapterId }) => chapterId === quizId);
  if (!quiz) throw new JobServiceError("QUIZ_NOT_FOUND");
  const parsed = LocalApiQuizAnswersSchema.safeParse(input);
  if (!parsed.success) throw new JobServiceError("INVALID_ANSWERS");
  const results = gradeItems(quiz, parsed.data.answers);
  if (!results) throw new JobServiceError("INVALID_ANSWERS");

  const directory = (await progressDirectory(out, jobId, "quiz-attempts", true))!;
  const concepts = textbookBaseline(book);
  const seen = new Set<string>();
  // Refuse a damaged history before committing another attempt.
  await collectProgress(directory, book, concepts, seen);
  const attempt = { schemaVersion: SCHEMA_VERSION, quizId, submittedAt: new Date().toISOString(), answers: parsed.data.answers };
  await writeArtifact(join(directory, `${randomUUID()}.json`), Buffer.from(JSON.stringify(attempt) + "\n"));
  // Include every attempt committed during our write, including our own.
  await collectProgress(directory, book, concepts, seen);
  return LocalApiQuizGradeSchema.parse({
    quizId, score: results.filter(({ correct }) => correct).length, total: results.length, results,
    mastery: [...concepts.values()],
  });
}
