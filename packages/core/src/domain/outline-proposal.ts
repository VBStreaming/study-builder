import { z } from "zod";
import { IdSchema, MasteryLevelSchema, nonBlank } from "./wire.js";

const ProjectKindSchema = z.enum(["loan-service", "service-api", "batch-job"]);
const StackSchema = z.enum(["java", "spring", "mysql", "postgresql"]);
const InfraSchema = z.enum(["homelab", "docker", "linux"]);

export const ApplicationContextProjectionSchema = z.strictObject({
  projectKind: ProjectKindSchema,
  stack: z.array(StackSchema).max(4),
  infra: z.array(InfraSchema).max(3),
});

export const OutlineProviderInputSchema = z.strictObject({
  topic: nonBlank(160),
  caps: z.strictObject({
    chapters: z.int().min(1).max(2),
    sectionsPerChapter: z.int().min(1).max(2),
  }),
  concepts: z.array(z.strictObject({ id: IdSchema, label: nonBlank(120) })).min(1).max(32),
  objectives: z.array(z.strictObject({
    id: IdSchema,
    conceptIds: z.array(IdSchema).min(1).max(8),
  })).min(1).max(64),
  knowledge: z.array(z.strictObject({ conceptId: IdSchema, level: MasteryLevelSchema })).max(32),
  context: ApplicationContextProjectionSchema.optional(),
});

export const OutlineProposalSchema = z.strictObject({
  title: nonBlank(200),
  chapters: z.array(z.strictObject({
    title: nonBlank(160),
    // One-based ordinals in this proposal; the pipeline assigns durable IDs.
    prerequisiteChapters: z.array(z.int().min(1).max(2)).max(1).optional(),
    sections: z.array(z.strictObject({
      title: nonBlank(160),
      conceptId: IdSchema,
      objectiveId: IdSchema,
      activity: nonBlank(480),
    })).min(1).max(2),
  })).min(1).max(2),
});

export type OutlineProviderInput = z.infer<typeof OutlineProviderInputSchema>;
export type OutlineProposal = z.infer<typeof OutlineProposalSchema>;
