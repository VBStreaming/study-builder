import { join } from "node:path";
import {
  AssessmentProposalSchema, AssessmentProviderInputSchema, AssessmentsSchema,
} from "../domain/assessment.js";
import type { AssessmentProposal, AssessmentProviderInput, Assessments, Quiz } from "../domain/assessment.js";
import { chapterMastery, CurriculumSchema } from "../domain/curriculum.js";
import { LearnerProfileSchema, projectContext } from "../domain/profile.js";
import {
  buildChapterPractice, defaultPracticeAdapter, PracticeSpecSchema, PublicExerciseSchema, publicPractice, validateChapterPractice,
} from "../domain/practice.js";
import type { PracticeAdapter, PracticeSpec } from "../domain/practice.js";
import { normalizeReviewedText, VerificationReportSchema } from "../domain/verification.js";
import { SCHEMA_VERSION } from "../domain/wire.js";
import { generateProposal } from "../providers/policy.js";
import { providerForProjectedStage } from "../providers/privacy.js";
import type { Provider } from "../providers/port.js";
import { repairFields } from "../providers/repair.js";
import { canonicalJson, sha256 } from "./canonical-json.js";
import type { CheckpointStage, StageContext } from "./checkpoints.js";
import type { StudyInput } from "./intake.js";
import { CheckpointError } from "./output-lease.js";
import { assertArtifact, ensurePrivateDirectory, hasPrivateDirectory, parseArtifact, readArtifact, writeArtifact } from "./stage-files.js";
import { verifyDrafts } from "./verification.js";

const promptVersion = 2;

function invalid(): never {
  throw new CheckpointError("INVALID_STAGE_OUTPUT");
}

function assessmentChapters(input: StudyInput, { outputs }: StageContext) {
  const curriculum = CurriculumSchema.safeParse(outputs.get("curriculum"));
  const report = VerificationReportSchema.safeParse(outputs.get("verification"));
  const profile = LearnerProfileSchema.safeParse(outputs.get("profile"));
  if (!curriculum.success || !profile.success || !report.success || report.data.status !== "passed"
      || canonicalJson(report.data) !== canonicalJson(verifyDrafts(curriculum.data, outputs.get("drafts"), input.pack))) {
    return invalid();
  }
  const claims = report.data.claims;
  const context = projectContext(profile.data);
  const factById = new Map(input.pack.facts.map((fact) => [fact.id, fact]));
  const objectiveById = new Map(input.pack.objectives.map((objective) => [objective.id, objective]));
  return curriculum.data.chapters.map((chapter) => {
    const objectives = chapter.objectiveIds.map((id) => {
      const sections = chapter.sections.filter((section) => section.objectiveId === id);
      const [first, ...rest] = sections;
      if (!first) return invalid();
      const sectionIds = new Set(sections.map((section) => section.id));
      return {
        id,
        outcome: objectiveById.get(id)?.outcome,
        level: chapterMastery([first.mastery, ...rest.map(({ mastery }) => mastery)]).level,
        claims: claims
          .filter((claim) => claim.chapterId === chapter.id && sectionIds.has(claim.sectionId))
          .map((claim) => ({ id: claim.id, statement: factById.get(claim.factId)?.statement })),
      };
    });
    const projected = AssessmentProviderInputSchema.safeParse({
      chapterId: chapter.id, objectives, ...(context ? { context } : {}),
    });
    if (!projected.success) return invalid();
    const conceptByClaim = new Map(claims.filter((claim) => claim.chapterId === chapter.id)
      .map((claim) => [claim.id, factById.get(claim.factId)!.conceptId]));
    return { chapter, projected: projected.data, conceptByClaim };
  });
}

function rationale(item: AssessmentProposal["items"][number], input: AssessmentProviderInput): string | undefined {
  const objective = input.objectives.find(({ id }) => id === item.objectiveId);
  const selected = item.options[item.correctIndex];
  const normalizedOptions = item.options.map(normalizeReviewedText);
  if (!objective || selected === undefined || new Set(normalizedOptions.map((text) => text.toLowerCase())).size !== item.options.length
      || new Set(item.claimIds).size !== item.claimIds.length) return undefined;
  const statements: string[] = [];
  for (const id of item.claimIds) {
    const claim = objective.claims.find((claim) => claim.id === id);
    if (!claim) return undefined;
    statements.push(claim.statement);
  }
  const correct = normalizeReviewedText(statements[0]);
  if (normalizeReviewedText(selected) !== correct) return undefined;
  const checked = new Set(objective.claims.map(({ statement }) => normalizeReviewedText(statement)));
  if (normalizedOptions.some((option, index) => index !== item.correctIndex && checked.has(option))) return undefined;
  return statements.join(" ");
}

function joinQuiz(proposal: AssessmentProposal, input: AssessmentProviderInput, conceptByClaim: ReadonlyMap<string, string>): Quiz {
  if (proposal.chapterId !== input.chapterId) return invalid();
  return {
    schemaVersion: SCHEMA_VERSION,
    chapterId: input.chapterId,
    items: proposal.items.map((item, index) => {
      const explanation = rationale(item, input);
      if (!explanation) return invalid();
      const conceptIds = [...new Set(item.claimIds.map((id) => conceptByClaim.get(id) ?? invalid()))];
      return { ...item, id: `${input.chapterId}-quiz-${index + 1}`, conceptIds, rationale: explanation };
    }),
  };
}

function sidecarDirectory({ out }: StageContext): string {
  return join(out, ".study", "assessment");
}

function sidecarBytes(set: PracticeSpec): Buffer {
  return Buffer.from(canonicalJson(set) + "\n");
}

export interface AssessmentStageOptions {
  readonly practiceAdapter?: PracticeAdapter;
  readonly signal?: AbortSignal;
  readonly shareProfile?: boolean;
}

/** Generate quizzes from verified claims and store full practice specs in private sidecars. */
export function createAssessmentStage(
  input: StudyInput,
  provider: Provider,
  { practiceAdapter = defaultPracticeAdapter, signal, shareProfile }: AssessmentStageOptions = {},
): CheckpointStage {
  const parsedAdapter = PublicExerciseSchema.shape.adapter.safeParse({
    id: practiceAdapter.id, version: practiceAdapter.version,
  });
  if (!parsedAdapter.success) throw new CheckpointError("INVALID_CHECKPOINT_CONFIG");
  const adapter = parsedAdapter.data;
  const { request } = input;

  return {
    id: "assessments",
    schemaVersion: 1,
    algorithmVersion: 3,
    promptVersion,
    provider: request.provider.kind === "mock" ? { kind: "mock" } : request.provider,
    input: { pack: request.pack, adapter },
    schema: AssessmentsSchema,
    async canReuse(context, payload) {
      const { chapters } = AssessmentsSchema.parse(payload);
      const expected = assessmentChapters(input, context);
      const dir = sidecarDirectory(context);
      if (!await hasPrivateDirectory(dir) || chapters.length !== expected.length) return false;
      for (const [index, entry] of chapters.entries()) {
        const { chapter, projected, conceptByClaim } = expected[index];
        const { quiz, exercise } = entry;
        if (entry.chapterId !== chapter.id || quiz.chapterId !== chapter.id || exercise.chapterId !== chapter.id
            || canonicalJson(adapter) !== canonicalJson(exercise.adapter)
            || quiz.items.some((item, i) => item.id !== `${chapter.id}-quiz-${i + 1}`
              || canonicalJson(item.conceptIds) !== canonicalJson([...new Set(item.claimIds.map((id) => conceptByClaim.get(id) ?? ""))])
              || item.rationale !== rationale(item, projected))) return false;
        const bytes = await readArtifact(join(dir, `${chapter.id}.json`));
        if (!bytes || sha256(bytes) !== entry.privateSetDigest) return false;
        const privateSet = PracticeSpecSchema.safeParse(parseArtifact(bytes));
        if (!privateSet.success || !bytes.equals(sidecarBytes(privateSet.data))
            || !validateChapterPractice(privateSet.data, chapter)
            || canonicalJson(publicPractice(privateSet.data, adapter)) !== canonicalJson(exercise)) return false;
      }
      return true;
    },
    async run(context) {
      const selected = providerForProjectedStage(provider, request.provider.kind, { hasVault: context.hasVault, shareProfile });
      const chapters: Assessments["chapters"] = [];
      const sidecars: { chapterId: string; bytes: Buffer }[] = [];
      for (const { chapter, projected, conceptByClaim } of assessmentChapters(input, context)) {
        const { value } = await generateProposal(selected, {
          stage: "assess", promptVersion, input: projected,
        }, {
          schema: AssessmentProposalSchema,
          repairFields: repairFields.assess,
          check(proposal) { joinQuiz(proposal, projected, conceptByClaim); },
        }, signal);
        const quiz = joinQuiz(value, projected, conceptByClaim);
        const { exercise, privateSet } = buildChapterPractice(chapter, practiceAdapter);
        const bytes = sidecarBytes(privateSet);
        sidecars.push({ chapterId: chapter.id, bytes });
        chapters.push({ chapterId: chapter.id, quiz, exercise, privateSetDigest: sha256(bytes) });
      }
      const dir = sidecarDirectory(context);
      await ensurePrivateDirectory(dir);
      for (const { chapterId } of sidecars) await assertArtifact(join(dir, `${chapterId}.json`));
      for (const { chapterId, bytes } of sidecars) await writeArtifact(join(dir, `${chapterId}.json`), bytes);
      return { schemaVersion: SCHEMA_VERSION, chapters };
    },
  };
}
