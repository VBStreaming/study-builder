import { conceptDictionary } from "../domain/concept-references.js";
import { chapterMastery, CurriculumSchema } from "../domain/curriculum.js";
import type { Curriculum } from "../domain/curriculum.js";
import { OutlineProposalSchema, OutlineProviderInputSchema } from "../domain/outline-proposal.js";
import type { OutlineProposal, OutlineProviderInput } from "../domain/outline-proposal.js";
import { checkProfile, createEmptyProfile, LearnerProfileSchema } from "../domain/profile.js";
import type { LearnerProfile } from "../domain/profile.js";
import { GenerateRequestSchema } from "../domain/request.js";
import { SCHEMA_VERSION, unknownMastery } from "../domain/wire.js";
import { createMockProvider } from "../providers/mock.js";
import { generateProposal } from "../providers/policy.js";
import { assertStudyConsent, projectSafeProfile, providerForProjectedStage } from "../providers/privacy.js";
import type { Provider } from "../providers/port.js";
import { repairFields } from "../providers/repair.js";
import { loadFixtureProfile, selectFixtureVault, validateFixtureOutput } from "../vault/fixture-profile.js";
import { canonicalJson } from "./canonical-json.js";
import { runCheckpointStages } from "./checkpoints.js";
import type { CheckpointStage } from "./checkpoints.js";
import { IntakeError, prepareStudyInput } from "./intake.js";
import type { StudyInput, StudyIntakeOptions } from "./intake.js";
import { validateOutputPaths } from "./output-lease.js";

const promptVersion = 1;
const versions = { schemaVersion: 1, algorithmVersion: 1 };
const chapterId = (index: number) => `chapter-${index + 1}`;
const unique = (ids: string[]) => [...new Set(ids)];

function projectOutlineInput({ request, pack }: StudyInput, profile: LearnerProfile): OutlineProviderInput {
  return OutlineProviderInputSchema.parse({
    topic: request.topic,
    caps: request.caps,
    concepts: pack.concepts.map(({ id, label }) => ({ id, label })),
    objectives: pack.objectives.map(({ id, conceptIds }) => ({ id, conceptIds })),
    ...projectSafeProfile(profile, pack.concepts),
  });
}

function validateCurriculum(curriculum: Curriculum, { request, pack }: StudyInput, profile: LearnerProfile): boolean {
  const { chapters, modules } = curriculum;
  if (curriculum.topic !== request.topic || chapters.length > request.caps.chapters) return false;

  const conceptIds = new Set(pack.concepts.map(({ id }) => id));
  const objectiveConcepts = new Map(pack.objectives.map(({ id, conceptIds }) => [id, conceptIds]));
  const mastery = new Map(profile.knowledge.map(({ conceptId, mastery }) => [conceptId, mastery]));
  const ids = new Set<string>();
  const earlierChapters = new Set<string>();
  function addId(id: string) {
    if (ids.has(id)) return false;
    ids.add(id);
    return true;
  }

  for (const chapter of chapters) {
    const [first, ...rest] = chapter.sections;
    if (!addId(chapter.id) || chapter.sections.length > request.caps.sectionsPerChapter
        || chapter.prerequisiteIds.some((id) => !earlierChapters.has(id))
        || canonicalJson(chapter.conceptIds) !== canonicalJson(unique(chapter.sections.map(({ conceptId }) => conceptId)))
        || canonicalJson(chapter.objectiveIds) !== canonicalJson(unique(chapter.sections.map(({ objectiveId }) => objectiveId)))
        || canonicalJson(chapter.mastery) !== canonicalJson(chapterMastery([first.mastery, ...rest.map(({ mastery }) => mastery)]))) {
      return false;
    }
    for (const section of chapter.sections) {
      if (!addId(section.id) || !conceptIds.has(section.conceptId)
          || !objectiveConcepts.get(section.objectiveId)?.includes(section.conceptId)
          || canonicalJson(section.mastery) !== canonicalJson(mastery.get(section.conceptId) ?? unknownMastery())) {
        return false;
      }
    }
    earlierChapters.add(chapter.id);
  }
  return modules.every(({ id }) => addId(id))
    && canonicalJson(chapters.map(({ id }) => id)) === canonicalJson(modules.flatMap(({ chapterIds }) => chapterIds));
}

function joinCurriculum({ title, chapters }: OutlineProposal, { request }: StudyInput, profile: LearnerProfile): Curriculum {
  const mastery = new Map(profile.knowledge.map(({ conceptId, mastery }) => [conceptId, mastery]));
  const localChapters = chapters.map(({ title, prerequisiteChapters, sections }, index) => {
    const id = chapterId(index);
    const localSections = sections.map((section, index) => ({
      ...section,
      id: `${id}-section-${index + 1}`,
      mastery: mastery.get(section.conceptId) ?? unknownMastery(),
    }));
    const [first, ...rest] = localSections;
    return {
      id,
      title,
      conceptIds: unique(localSections.map(({ conceptId }) => conceptId)),
      objectiveIds: unique(localSections.map(({ objectiveId }) => objectiveId)),
      prerequisiteIds: (prerequisiteChapters ?? []).map((ordinal) => chapterId(ordinal - 1)),
      mastery: chapterMastery([first.mastery, ...rest.map(({ mastery }) => mastery)]),
      sections: localSections,
    };
  });
  return {
    schemaVersion: SCHEMA_VERSION,
    topic: request.topic,
    language: request.language,
    title,
    modules: [{ id: "module-1", title, chapterIds: localChapters.map(({ id }) => id) }],
    chapters: localChapters,
  };
}

export interface FoundationStageOptions {
  /** Local profile from a vault adapter or a synthetic test; never raw notes. */
  readonly profile?: LearnerProfile;
  readonly shareProfile?: boolean;
  readonly signal?: AbortSignal;
}

export function createFoundationStages(
  input: StudyInput,
  provider: Provider,
  options: FoundationStageOptions = {},
): CheckpointStage[] {
  const { pack, request } = input;
  const profileSchema = LearnerProfileSchema.refine((profile) => checkProfile(profile, pack));
  const dictionary = conceptDictionary(pack);
  const wire = LearnerProfileSchema.safeParse(options.profile ?? createEmptyProfile(pack));
  if (!wire.success) throw new IntakeError("INVALID_REQUEST");
  for (const { conceptId, mastery } of wire.data.knowledge) {
    dictionary.requireIds([conceptId, ...mastery.evidence.map((e) => e.concept)]);
  }
  const profile = wire.data;
  if (!checkProfile(profile, pack)) throw new IntakeError("INVALID_REQUEST");
  const curriculumSchema = CurriculumSchema.refine((curriculum) => validateCurriculum(curriculum, input, profile));

  return [
    {
      id: "request",
      ...versions,
      input: request,
      schema: GenerateRequestSchema,
      run: () => request,
    },
    {
      id: "profile",
      ...versions,
      input: profile,
      schema: profileSchema,
      run: () => profile,
    },
    {
      id: "curriculum",
      ...versions,
      promptVersion,
      provider: request.provider.kind === "mock" ? { kind: "mock" } : request.provider,
      schema: curriculumSchema,
      async run({ previous, hasVault }) {
        const currentProfile = profileSchema.parse(previous);
        const privacy = { hasVault: hasVault || options.profile !== undefined, shareProfile: options.shareProfile };
        let curriculum: Curriculum | undefined;
        await generateProposal(providerForProjectedStage(provider, request.provider.kind, privacy), {
          stage: "outline",
          promptVersion,
          input: projectOutlineInput(input, currentProfile),
        }, {
          schema: OutlineProposalSchema,
          repairFields: repairFields.outline,
          check(proposal) {
            const joined = joinCurriculum(proposal, input, currentProfile);
            dictionary.requireChapters(joined.chapters);
            curriculum = curriculumSchema.parse(joined);
          },
        }, options.signal);
        return curriculum!;
      },
    },
  ];
}

export interface CurriculumPipelineOptions extends StudyIntakeOptions, FoundationStageOptions {
  readonly out: string;
  readonly vault?: string;
  readonly resume?: boolean;
}

/** Resolve the selector before user-supplied vault path I/O, and keep injected profiles local. */
export async function prepareProfiledStudy(options: CurriculumPipelineOptions, provider?: Provider) {
  const input = await prepareStudyInput(options);
  const { request } = input;
  assertStudyConsent(provider, request.provider.kind, {
    hasVault: options.vault !== undefined || options.profile !== undefined, shareProfile: options.shareProfile,
  });
  if ((!provider && request.provider.kind !== "mock") || (options.profile !== undefined && options.vault === undefined)) {
    throw new IntakeError("INVALID_REQUEST");
  }

  // An injected profile is an embedding/test seam; its source is not read by this pipeline.
  const vault = options.vault !== undefined && options.profile === undefined
    ? selectFixtureVault(options.vault) : options.vault;
  const out = await validateFixtureOutput(options.out);
  if (options.profile !== undefined) await validateOutputPaths({ out, vault });
  const profile = options.profile ?? (vault === undefined ? undefined : await loadFixtureProfile(vault, input.pack));
  const selected = provider ?? createMockProvider(request.provider.kind === "mock" ? request.provider.seed : undefined);
  return { input, selected, profile, out, vault };
}

export async function runCurriculumPipeline(options: CurriculumPipelineOptions, provider?: Provider) {
  const { input, selected, profile, out, vault } = await prepareProfiledStudy(options, provider);
  const result = await runCheckpointStages({ ...options, out, vault, topic: input.request.topic },
    createFoundationStages(input, selected, { ...options, profile }));
  return {
    ...result,
    request: GenerateRequestSchema.parse(result.outputs.get("request")),
    profile: LearnerProfileSchema.parse(result.outputs.get("profile")),
    curriculum: CurriculumSchema.parse(result.outputs.get("curriculum")),
  };
}
