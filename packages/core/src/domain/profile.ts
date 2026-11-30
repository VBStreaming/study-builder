import { z } from "zod";
import { ApplicationContextProjectionSchema } from "./outline-proposal.js";
import type { SourcePack } from "./source-pack.js";
import { RelativePathSchema, SCHEMA_VERSION, unknownMastery, UserKnowledgeSchema } from "./wire.js";

export const LearnerProfileSchema = z.strictObject({
  schemaVersion: z.literal(SCHEMA_VERSION),
  knowledge: z.array(UserKnowledgeSchema).max(32),
  context: ApplicationContextProjectionSchema.extend({
    supportingNotes: z.array(RelativePathSchema).min(1).max(32),
  }).optional(),
});
export type LearnerProfile = z.infer<typeof LearnerProfileSchema>;
export type ApplicationContextProjection = z.infer<typeof ApplicationContextProjectionSchema>;

/** The only context fields available for any provider stage. */
export function projectContext(profile: LearnerProfile): ApplicationContextProjection | undefined {
  if (!profile.context) return undefined;
  const { projectKind, stack, infra } = profile.context;
  return { projectKind, stack: [...stack], infra: [...infra] };
}

export function createEmptyProfile(pack: SourcePack): LearnerProfile {
  return {
    schemaVersion: SCHEMA_VERSION,
    knowledge: pack.concepts.map(({ id }) => ({ conceptId: id, mastery: unknownMastery() })),
  };
}

/** A local profile is evidence for learning, not a source of facts. */
export function checkProfile(profile: LearnerProfile, pack: SourcePack): boolean {
  const concepts = new Set(pack.concepts.map(({ id }) => id));
  const seen = new Set<string>();
  for (const { conceptId, mastery } of profile.knowledge) {
    if (!concepts.has(conceptId) || seen.has(conceptId)
      || mastery.evidence.some((item) => item.concept !== conceptId || item.excerpt !== undefined)) return false;
    seen.add(conceptId);
  }
  const context = profile.context;
  return !context || [context.stack, context.infra, context.supportingNotes]
    .every((list) => new Set(list).size === list.length);
}
