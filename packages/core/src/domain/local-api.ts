import { z } from "zod";
import { QuizSchema } from "./assessment.js";
import { CurriculumSchema } from "./curriculum.js";
import { JobIdSchema, JobLevelSchema, JobProviderKindSchema, TextbookContentSchema } from "./job.js";
import { PublicExerciseSchema } from "./practice.js";
import { TextbookManifestSchema } from "./textbook.js";
import { ConceptSchema, IdSchema, MasteryLevelSchema, MasterySchema, nonBlank } from "./wire.js";

export const LocalApiHealthSchema = z.strictObject({ status: z.literal("ok") });

export const LocalApiPacksSchema = z.strictObject({
  packs: z.array(z.strictObject({
    id: IdSchema,
    topics: z.array(nonBlank(160)).min(1).max(16),
    concepts: z.array(ConceptSchema).min(1).max(32),
  })).min(1).max(32),
});

export const LocalApiCreateJobSchema = z.strictObject({
  topic: nonBlank(160),
  level: JobLevelSchema.optional(),
  vaultPath: nonBlank(4096).optional(),
  consent: z.boolean().optional(),
  provider: JobProviderKindSchema.optional(),
  model: nonBlank(120).optional(),
  shareProfile: z.boolean().optional(),
});

export const LocalApiJobsSchema = z.strictObject({
  jobs: z.array(z.strictObject({
    id: JobIdSchema,
    status: z.enum(["queued", "running", "done", "failed"]),
    topic: LocalApiCreateJobSchema.shape.topic,
    createdAt: z.iso.datetime(),
  })),
});

export const LocalApiOutlineSchema = z.strictObject({ curriculum: CurriculumSchema, approved: z.boolean() });

const PublicQuizItemSchema = QuizSchema.shape.items.element.pick({
  objectiveId: true, question: true, options: true, claimIds: true, id: true, conceptIds: true,
});
const publicQuizItems = z.array(PublicQuizItemSchema).min(1).max(4);
const readerChapter = TextbookContentSchema.shape.chapters.element.extend(
  TextbookManifestSchema.shape.chapters.element.pick({ title: true, mastery: true, sections: true }).shape,
);
export const LocalApiTextbookSchema = TextbookContentSchema.extend({
  chapters: z.array(readerChapter).min(1).max(2),
  quizzes: z.array(QuizSchema.omit({ items: true }).extend({
    id: IdSchema,
    items: publicQuizItems,
  })).min(1).max(2),
});

const stepId = z.string().min(1).max(73); // "<chapter ID>/<step type>"
export const LocalApiLessonSchema = z.strictObject({
  chapters: z.array(z.strictObject({
    id: IdSchema,
    title: readerChapter.shape.title,
    steps: z.tuple([
      z.strictObject({ type: z.literal("content"), id: stepId, markdown: readerChapter.shape.markdown }),
      z.strictObject({ type: z.literal("quiz"), id: stepId, quizId: IdSchema, items: publicQuizItems }),
      z.strictObject({ type: z.literal("exercise"), id: stepId, exerciseId: IdSchema, spec: PublicExerciseSchema }),
    ]),
  })).min(1).max(2),
});

export const LocalApiExerciseRunSchema = z.strictObject({ status: z.literal("not_implemented") });

export const LocalApiProgressSchema = z.strictObject({
  mastery: z.array(z.strictObject({
    conceptId: IdSchema,
    baseline: MasterySchema,
    level: MasteryLevelSchema,
    answered: z.int().nonnegative(),
    correct: z.int().nonnegative(),
  })).min(1).max(32),
});

const OptionIndexSchema = z.int().min(0).max(3);
const SubmittedAnswerSchema = z.strictObject({ itemId: IdSchema, selectedIndex: OptionIndexSchema });
export const LocalApiQuizAnswersSchema = z.strictObject({
  answers: z.array(SubmittedAnswerSchema).min(1).max(4),
});
export const LocalApiQuizGradeSchema = z.strictObject({
  mastery: LocalApiProgressSchema.shape.mastery,
  quizId: IdSchema,
  score: z.int().min(0).max(4),
  total: z.int().min(1).max(4),
  results: z.array(SubmittedAnswerSchema.extend({
    correctIndex: OptionIndexSchema,
    correct: z.boolean(),
    rationale: QuizSchema.shape.items.element.shape.rationale,
  })).min(1).max(4),
});
export const LocalApiErrorSchema = z.strictObject({
  error: z.strictObject({ code: z.string().regex(/^[A-Z][A-Z0-9_]{0,63}$/), retryable: z.boolean() }),
});
