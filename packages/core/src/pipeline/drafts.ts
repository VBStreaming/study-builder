import { CurriculumSchema } from "../domain/curriculum.js";
import type { CurriculumChapter } from "../domain/curriculum.js";
import { DraftProposalSchema, DraftProviderInputSchema, DraftsSchema } from "../domain/drafts.js";
import type { DraftChapter, DraftProposal, DraftProviderInput } from "../domain/drafts.js";
import { LearnerProfileSchema, projectContext } from "../domain/profile.js";
import type { LearnerProfile } from "../domain/profile.js";
import { SCHEMA_VERSION } from "../domain/wire.js";
import { generateProposal } from "../providers/policy.js";
import { providerForProjectedStage } from "../providers/privacy.js";
import type { Provider } from "../providers/port.js";
import { repairFields } from "../providers/repair.js";
import type { CheckpointStage } from "./checkpoints.js";
import type { FoundationStageOptions } from "./curriculum.js";
import type { StudyInput } from "./intake.js";
import { CheckpointError } from "./output-lease.js";

const promptVersion = 1;

function projectDraftInput(chapter: CurriculumChapter, { request, pack }: StudyInput, profile: LearnerProfile): DraftProviderInput {
  const concepts = new Map(pack.concepts.map(({ id, label }) => [id, label]));
  const objectives = new Map(pack.objectives.map(({ id, outcome }) => [id, outcome]));
  const chapterConcepts = new Set(chapter.conceptIds);
  const context = projectContext(profile);
  const result = DraftProviderInputSchema.safeParse({
    topic: request.topic,
    chapterId: chapter.id,
    sections: chapter.sections.map(({ id, conceptId, objectiveId, mastery }) => ({
      id,
      conceptId,
      conceptLabel: concepts.get(conceptId),
      objectiveId,
      objective: objectives.get(objectiveId),
      level: mastery.level,
    })),
    facts: pack.facts.filter(({ conceptId }) => chapterConcepts.has(conceptId)),
    ...(context ? { context } : {}),
  });
  if (!result.success) throw new CheckpointError("INVALID_CHECKPOINT_CONFIG");
  return result.data;
}

function checkMembership(chapter: CurriculumChapter, proposal: DraftProposal) {
  const expected = new Set(chapter.sections.map(({ id }) => id));
  if (proposal.chapterId !== chapter.id || proposal.sections.some(({ id }) => !expected.delete(id)) || expected.size !== 0) {
    throw new CheckpointError("INVALID_STAGE_OUTPUT");
  }
}

/** One bounded proposal per chapter, then commit the complete local draft as one checkpoint. */
export function createDraftStage(input: StudyInput, provider: Provider, options: FoundationStageOptions = {}): CheckpointStage {
  const { request } = input;
  return {
    id: "drafts",
    schemaVersion: 2,
    algorithmVersion: 1,
    promptVersion,
    provider: request.provider.kind === "mock" ? { kind: "mock" } : request.provider,
    input: request.pack,
    schema: DraftsSchema,
    async run({ outputs, hasVault }) {
      const curriculum = CurriculumSchema.safeParse(outputs.get("curriculum"));
      const profile = LearnerProfileSchema.safeParse(outputs.get("profile"));
      if (!curriculum.success || !profile.success) throw new CheckpointError("INVALID_STAGE_OUTPUT");
      const privacy = {
        hasVault: hasVault || options.profile !== undefined || profile.data.context !== undefined
          || profile.data.knowledge.some(({ mastery }) => mastery.evidence.length > 0),
        shareProfile: options.shareProfile,
      };
      const selected = providerForProjectedStage(provider, request.provider.kind, privacy);

      const chapters: DraftChapter[] = [];
      for (const chapter of curriculum.data.chapters) {
        const { value } = await generateProposal(selected, {
          stage: "draft",
          promptVersion,
          input: projectDraftInput(chapter, input, profile.data),
        }, {
          schema: DraftProposalSchema,
          repairFields: repairFields.draft,
          check(proposal) {
            checkMembership(chapter, proposal);
          },
        }, options.signal);
        const byId = new Map(value.sections.map((section) => [section.id, section.blocks]));
        chapters.push({
          ...chapter,
          sections: chapter.sections.map((section) => ({
            ...section,
            blocks: byId.get(section.id)!.map((block, index) => ({ ...block, id: `${section.id}-block-${index + 1}` })),
          })),
        });
      }
      return { schemaVersion: SCHEMA_VERSION, chapters };
    },
  };
}
