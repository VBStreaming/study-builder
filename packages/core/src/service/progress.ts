import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import type { Quiz } from "../domain/assessment.js";
import { JobIdSchema } from "../domain/job.js";
import type { TextbookContent } from "../domain/job.js";
import { LocalApiProgressSchema, LocalApiQuizAnswersSchema, LocalApiQuizAttemptsSchema, LocalApiQuizGradeSchema } from "../domain/local-api.js";
import { IdSchema, SCHEMA_VERSION } from "../domain/wire.js";
import { CheckpointError } from "../pipeline/output-lease.js";
import { ensurePrivateDirectory, entry, hasPrivateDirectory, parseArtifact, readArtifact, writeArtifact } from "../pipeline/stage-files.js";
import { JobServiceError } from "./job-error.js";

const attemptSchema = LocalApiQuizAnswersSchema.extend({
  schemaVersion: z.literal(SCHEMA_VERSION), quizId: IdSchema, submittedAt: z.iso.datetime().optional(),
});
const attemptIdSchema = z.uuidv4();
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
async function attemptDirectory(out: string, jobId: string, create: boolean) {
  if (!JobIdSchema.safeParse(jobId).success) throw new JobServiceError("NOT_FOUND");
  const study = join(out, ".study");
  if (!await hasPrivateDirectory(study)) throw new CheckpointError("OUTPUT_NOT_OWNED");
  const root = join(study, "quiz-attempts");
  const directory = join(root, jobId);
  for (const path of [root, directory]) {
    if (create) await ensurePrivateDirectory(path);
    else if (!await hasPrivateDirectory(path)) return undefined;
  }
  return directory;
}

async function* validatedAttempts(directory: string, book: TextbookContent, seen?: Set<string>) {
  const names = await readdir(directory).catch(() => { throw new CheckpointError("OUTPUT_IO"); });
  for (const name of names) {
    // Atomic writes may leave private temporary files after an interrupted process.
    if (name.endsWith(".tmp") || seen?.has(name)) continue;
    const id = name.slice(0, -5);
    if (!name.endsWith(".json") || !attemptIdSchema.safeParse(id).success) {
      throw new CheckpointError("OUTPUT_IO");
    }
    const path = join(directory, name);
    const bytes = await readArtifact(path, 2048);
    const attempt = attemptSchema.safeParse(bytes && parseArtifact(bytes));
    if (!attempt.success) throw new CheckpointError("OUTPUT_IO");
    const quiz = book.quizzes.find(({ chapterId }) => chapterId === attempt.data.quizId);
    if (!quiz) throw new CheckpointError("OUTPUT_IO");
    const results = gradeItems(quiz, attempt.data.answers);
    if (!results) throw new CheckpointError("OUTPUT_IO");
    seen?.add(name);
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
  const directory = await attemptDirectory(out, jobId, false);
  if (directory) await collectProgress(directory, book, concepts);
  return LocalApiProgressSchema.parse({ mastery: [...concepts.values()] });
}

export async function readQuizAttempts(out: string, jobId: string, book: TextbookContent) {
  const directory = await attemptDirectory(out, jobId, false);
  const attempts: z.infer<typeof LocalApiQuizAttemptsSchema>["attempts"] = [];
  if (directory) {
    for await (const { id, path, results, attempt } of validatedAttempts(directory, book)) {
      // Older stores recorded the commit time only as the attempt file's mtime.
      const submittedAt = attempt.submittedAt ?? (await entry(path))?.mtime.toISOString();
      if (!submittedAt) throw new CheckpointError("OUTPUT_IO");
      attempts.push({
        id, quizId: attempt.quizId, submittedAt, answers: attempt.answers,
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

  const directory = (await attemptDirectory(out, jobId, true))!;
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
