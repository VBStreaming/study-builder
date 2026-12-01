import { z } from "zod";
import { QuizSchema } from "./assessment.js";
import { CurriculumSchema, CurriculumSectionSchema } from "./curriculum.js";
import { GenerationJobSchema, JobLevelSchema, JobProviderKindSchema, PublicErrorSchema, TextbookContentSchema } from "./job.js";
import { PublicExerciseSchema } from "./practice.js";
import { SourcePackSchema } from "./source-pack.js";
import { TextbookManifestSchema } from "./textbook.js";
import { ConceptSchema, IdSchema, MasteryLevelSchema, MasterySchema, nonBlank, RelativePathSchema } from "./wire.js";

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
  requireOutlineApproval: z.boolean().default(true),
  requirePublishApproval: z.boolean().default(false),
});

export const LocalApiJobsSchema = z.strictObject({ jobs: z.array(GenerationJobSchema) });
export const LocalApiOutlineSchema = z.strictObject({ curriculum: CurriculumSchema, approved: z.boolean() });
export const LocalApiPublishApprovalSchema = z.strictObject({ approved: z.literal(true) });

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
export function lessonStepIds(chapterId: string) {
  return { content: chapterId + "/content", quiz: chapterId + "/quiz", exercise: chapterId + "/exercise" };
}
export const LocalApiStepReadSchema = z.strictObject({ stepId, read: z.literal(true) });
const lessonSection = CurriculumSectionSchema.pick({ id: true, title: true, mastery: true }).extend({
  markdown: readerChapter.shape.markdown,
  references: z.array(SourcePackSchema.shape.sources.element.omit({ id: true }).extend({
    sourceId: IdSchema, n: z.int().min(1).max(64),
  })).max(64),
});
export const LocalApiLessonSchema = z.strictObject({
  chapters: z.array(z.strictObject({
    id: IdSchema,
    title: readerChapter.shape.title,
    intro: z.string(),
    links: z.array(z.strictObject({
      text: readerChapter.shape.title,
      stepId: z.string().max(72).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\/content(?![\s\S])/),
    })).min(1).optional(),
    objectives: z.array(SourcePackSchema.shape.objectives.element.pick({ id: true, outcome: true })).min(1).max(2).optional(),
    steps: z.tuple([
      z.strictObject({
        type: z.literal("content"), id: stepId, markdown: readerChapter.shape.markdown,
        sections: z.array(lessonSection).min(1).max(2),
      }),
      z.strictObject({ type: z.literal("quiz"), id: stepId, quizId: IdSchema, items: publicQuizItems }),
      z.strictObject({ type: z.literal("exercise"), id: stepId, exerciseId: IdSchema, spec: PublicExerciseSchema }),
    ]),
  })).min(1).max(2),
});

export const LocalApiExerciseRunSchema = z.strictObject({ status: z.literal("not_implemented") });

const kib = 1024;
function boundedUtf8(bytes: number) {
  return z.string().max(bytes).refine((value) => Buffer.byteLength(value, "utf8") <= bytes)
    .describe("Maximum UTF-8 bytes: " + bytes);
}
export const LocalApiExerciseSubmissionSchema = z.strictObject({
  files: z.array(z.strictObject({
    path: RelativePathSchema.max(200).regex(/^[^\x80-\x9f]*$/u),
    content: boundedUtf8(8 * kib),
  })).min(1).max(8),
  stdin: boundedUtf8(2 * kib).optional(),
}).refine(({ files, stdin }) =>
  files.reduce((sum, file) => sum + Buffer.byteLength(file.content), Buffer.byteLength(stdin ?? "")) <= 12 * kib,
).describe("The combined file contents and stdin must fit within 12 KiB of UTF-8.");

export const LocalApiProgressSchema = z.strictObject({
  readSteps: z.array(stepId).max(6),
  runs: z.array(z.strictObject({
    exerciseId: IdSchema, action: z.enum(["run", "submit"]), at: z.iso.datetime(),
  })),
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
export const LocalApiQuizAttemptsSchema = z.strictObject({
  attempts: z.array(z.strictObject({
    answers: z.array(SubmittedAnswerSchema.extend({ correct: z.boolean() })).min(1).max(4),
    id: z.uuidv4(), quizId: IdSchema, submittedAt: z.iso.datetime(),
    score: z.int().min(0).max(4), total: z.int().min(1).max(4),
  })),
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
export const LocalApiErrorSchema = z.strictObject({ error: PublicErrorSchema });
