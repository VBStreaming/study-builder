import { z } from "zod";
import { CurriculumChapterSchema, CurriculumSectionSchema } from "./curriculum.js";
import { ApplicationContextProjectionSchema } from "./outline-proposal.js";
import { SourcePackSchema } from "./source-pack.js";
import { IdSchema, MasteryLevelSchema, nonBlank, SCHEMA_VERSION } from "./wire.js";

export const DraftProviderInputSchema = z.strictObject({
  topic: nonBlank(160),
  chapterId: IdSchema,
  sections: z.array(z.strictObject({
    id: IdSchema,
    conceptId: IdSchema,
    conceptLabel: nonBlank(120),
    objectiveId: IdSchema,
    objective: nonBlank(500),
    level: MasteryLevelSchema,
  })).min(1).max(2),
  facts: z.array(SourcePackSchema.shape.facts.element).max(128),
  context: ApplicationContextProjectionSchema.optional(),
});

const ClaimProposalSchema = z.strictObject({
  kind: z.literal("claim"),
  // An absent citation is diagnosed by verification, not a provider JSON retry.
  factId: IdSchema.optional(),
  sourceId: IdSchema.optional(),
  locator: nonBlank(400).optional(),
  statement: nonBlank(1000),
});

const IllustrationProposalSchema = z.strictObject({
  kind: z.literal("illustration"),
  prompt: nonBlank(480),
});

const ProposalBlockSchema = z.discriminatedUnion("kind", [ClaimProposalSchema, IllustrationProposalSchema]);
export const DraftBlockSchema = z.discriminatedUnion("kind", [
  ClaimProposalSchema.extend({ id: IdSchema }),
  IllustrationProposalSchema.extend({ id: IdSchema }),
]);

export const DraftProposalSchema = z.strictObject({
  chapterId: IdSchema,
  sections: z.array(z.strictObject({
    id: IdSchema,
    blocks: z.array(ProposalBlockSchema).min(1).max(8),
  })).min(1).max(2),
});

export const DraftSectionSchema = CurriculumSectionSchema.extend({
  blocks: z.array(DraftBlockSchema).min(1).max(8),
});
export const DraftChapterSchema = CurriculumChapterSchema.extend({
  sections: z.array(DraftSectionSchema).min(1).max(2),
});
export const DraftsSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  chapters: z.array(DraftChapterSchema).min(1).max(2),
});

export type DraftProviderInput = z.infer<typeof DraftProviderInputSchema>;
export type DraftProposal = z.infer<typeof DraftProposalSchema>;
export type DraftBlock = z.infer<typeof DraftBlockSchema>;
export type DraftSection = z.infer<typeof DraftSectionSchema>;
export type DraftChapter = z.infer<typeof DraftChapterSchema>;
export type Drafts = z.infer<typeof DraftsSchema>;
