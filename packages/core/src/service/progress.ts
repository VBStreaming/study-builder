import { randomUUID } from "node:crypto";
import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import type { Quiz } from "../domain/assessment.js";
import { JobIdSchema } from "../domain/job.js";
import type { TextbookContent } from "../domain/job.js";
import { LocalApiProgressSchema, LocalApiQuizAnswersSchema, LocalApiQuizGradeSchema } from "../domain/local-api.js";
import { IdSchema, SCHEMA_VERSION } from "../domain/wire.js";
import { CheckpointError } from "../pipeline/output-lease.js";
import { ensurePrivateDirectory, hasPrivateDirectory, parseArtifact, readArtifact, writeArtifact } from "../pipeline/stage-files.js";
import { JobServiceError } from "./job-error.js";

const attemptSchema = LocalApiQuizAnswersSchema.extend({ schemaVersion: z.literal(SCHEMA_VERSION), quizId: IdSchema });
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

async function collectAttempts(
  directory: string, book: TextbookContent, concepts: Map<string, ConceptProgress>, seen: Set<string>,
) {
  const names = await readdir(directory).catch(() => { throw new CheckpointError("OUTPUT_IO"); });
  for (const name of names) {
    // Atomic writes may leave private temporary files after an interrupted process.
    if (name.endsWith(".tmp") || seen.has(name)) continue;
    if (!name.endsWith(".json") || !attemptIdSchema.safeParse(name.slice(0, -5)).success) {
      throw new CheckpointError("OUTPUT_IO");
    }
    const bytes = await readArtifact(join(directory, name), 2048);
    const attempt = attemptSchema.safeParse(bytes && parseArtifact(bytes));
    if (!attempt.success) throw new CheckpointError("OUTPUT_IO");
    const quiz = book.quizzes.find(({ chapterId }) => chapterId === attempt.data.quizId);
    if (!quiz) throw new CheckpointError("OUTPUT_IO");
    const results = gradeItems(quiz, attempt.data.answers);
    if (!results) throw new CheckpointError("OUTPUT_IO");
    for (const [index, { correct }] of results.entries()) {
      for (const conceptId of quiz.items[index].conceptIds) {
        const concept = concepts.get(conceptId);
        if (!concept) throw new CheckpointError("OUTPUT_IO");
        concept.answered++;
        if (correct) concept.correct++;
        concept.level = concept.correct === 0 ? "unknown" : concept.correct === concept.answered ? "known" : "partial";
      }
    }
    seen.add(name);
  }
}

export async function readLearningProgress(out: string, jobId: string, book: TextbookContent) {
  const concepts = textbookBaseline(book);
  const directory = await attemptDirectory(out, jobId, false);
  if (directory) await collectAttempts(directory, book, concepts, new Set());
  return LocalApiProgressSchema.parse({ mastery: [...concepts.values()] });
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
  await collectAttempts(directory, book, concepts, seen);
  const attempt = { schemaVersion: SCHEMA_VERSION, quizId, answers: parsed.data.answers };
  await writeArtifact(join(directory, `${randomUUID()}.json`), Buffer.from(JSON.stringify(attempt) + "\n"));
  // Include every attempt committed during our write, including our own.
  await collectAttempts(directory, book, concepts, seen);
  return LocalApiQuizGradeSchema.parse({
    quizId, score: results.filter(({ correct }) => correct).length, total: results.length, results,
    mastery: [...concepts.values()],
  });
}
