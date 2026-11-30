import { z } from "zod";
import { CheckpointMetaSchema } from "./checkpoint-meta.js";
import { CurriculumSchema } from "./curriculum.js";
import { DraftProposalSchema, DraftProviderInputSchema, DraftsSchema } from "./drafts.js";
import { LearnerProfileSchema } from "./profile.js";
import { OutlineProposalSchema, OutlineProviderInputSchema } from "./outline-proposal.js";
import { GenerateRequestSchema } from "./request.js";
import { SourcePackSchema } from "./source-pack.js";
import {
  ConceptSchema,
  IdSchema,
  MasteryEvidenceSchema,
  MasterySchema,
  UserKnowledgeSchema,
} from "./wire.js";

export const wireSchemas = {
  id: IdSchema,
  concept: ConceptSchema,
  "mastery-evidence": MasteryEvidenceSchema,
  mastery: MasterySchema,
  "user-knowledge": UserKnowledgeSchema,
  request: GenerateRequestSchema,
  "source-pack": SourcePackSchema,
  "outline-provider-input": OutlineProviderInputSchema,
  "outline-proposal": OutlineProposalSchema,
  "checkpoint-meta": CheckpointMetaSchema,
  profile: LearnerProfileSchema,
  curriculum: CurriculumSchema,
  "draft-provider-input": DraftProviderInputSchema,
  "draft-proposal": DraftProposalSchema,
  drafts: DraftsSchema,
};

export function exportWireSchema(schema: z.ZodType) {
  return z.toJSONSchema(schema, { target: "draft-2020-12", io: "input" });
}
