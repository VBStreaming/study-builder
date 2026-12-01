import { z } from "zod";
import { QuizSchema } from "./assessment.js";
import { JobLevelSchema, JobProviderKindSchema, TextbookContentSchema } from "./job.js";
import { TextbookManifestSchema } from "./textbook.js";
import { ConceptSchema, IdSchema, nonBlank } from "./wire.js";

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

const PublicQuizItemSchema = QuizSchema.shape.items.element.omit({ correctIndex: true, rationale: true });
const readerChapter = TextbookContentSchema.shape.chapters.element.extend(
  TextbookManifestSchema.shape.chapters.element.pick({ title: true, mastery: true, sections: true }).shape,
);
export const LocalApiTextbookSchema = TextbookContentSchema.extend({
  chapters: z.array(readerChapter).min(1).max(2),
  quizzes: z.array(QuizSchema.omit({ items: true }).extend({
    id: IdSchema,
    items: z.array(PublicQuizItemSchema).min(1).max(4),
  })).min(1).max(2),
});

const OptionIndexSchema = z.int().min(0).max(3);
const SubmittedAnswerSchema = z.strictObject({ itemId: IdSchema, selectedIndex: OptionIndexSchema });
export const LocalApiQuizAnswersSchema = z.strictObject({
  answers: z.array(SubmittedAnswerSchema).min(1).max(4),
});
export const LocalApiQuizGradeSchema = z.strictObject({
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
