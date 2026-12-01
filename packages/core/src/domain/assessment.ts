import { z } from "zod";
import { ApplicationContextProjectionSchema } from "./outline-proposal.js";
import { PublicExerciseSchema } from "./practice.js";
import { DigestSchema, IdSchema, MasteryLevelSchema, nonBlank, SCHEMA_VERSION } from "./wire.js";

const assessedClaim = z.strictObject({ id: IdSchema, statement: nonBlank(1000) });
export const AssessmentProviderInputSchema = z.strictObject({
  chapterId: IdSchema,
  objectives: z.array(z.strictObject({
    id: IdSchema,
    outcome: nonBlank(500),
    level: MasteryLevelSchema.optional(),
    claims: z.array(assessedClaim).min(1).max(16),
  })).min(1).max(2),
  context: ApplicationContextProjectionSchema.optional(),
});

const QuizProposalItemSchema = z.strictObject({
  objectiveId: IdSchema,
  question: nonBlank(700),
  options: z.array(nonBlank(1000)).min(2).max(4),
  correctIndex: z.int().min(0).max(3),
  claimIds: z.array(IdSchema).min(1).max(8),
});
export const AssessmentProposalSchema = z.strictObject({
  chapterId: IdSchema,
  items: z.array(QuizProposalItemSchema).min(1).max(4),
});

export const QuizSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  chapterId: IdSchema,
  items: z.array(QuizProposalItemSchema.extend({
    id: IdSchema,
    conceptIds: z.array(IdSchema).min(1).max(2),
    rationale: nonBlank(8007),
  })).min(1).max(4),
});

export const AssessmentsSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  chapters: z.array(z.strictObject({
    chapterId: IdSchema,
    quiz: QuizSchema,
    exercise: PublicExerciseSchema,
    privateSetDigest: DigestSchema,
  })).min(1).max(2),
});

export type AssessmentProviderInput = z.infer<typeof AssessmentProviderInputSchema>;
export type AssessmentProposal = z.infer<typeof AssessmentProposalSchema>;
export type Quiz = z.infer<typeof QuizSchema>;
export type Assessments = z.infer<typeof AssessmentsSchema>;

// The lead also replaces the legacy lead and goal label in questions already at the 700-character limit.
export function objectiveQuizQuestion(outcome: string, prompt = "학습서에서 확인한 설명은 무엇인가요?"): string {
  return `학습 목표 ‘${outcome}’에 비춰 볼 때, ${prompt}`;
}

export function publicQuizItems(quiz: Quiz) {
  return quiz.items.map(({ id, objectiveId, conceptIds, claimIds, question, options }) => ({
    id, objectiveId, conceptIds, claimIds, question, options,
  }));
}
