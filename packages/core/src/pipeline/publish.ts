import { mkdir, mkdtemp, opendir, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";
import type { TextbookContent } from "../domain/job.js";
import type { CheckpointMeta } from "../domain/checkpoint-meta.js";
import { AssessmentsSchema, objectiveQuizQuestion, publicQuizItems, QuizSchema } from "../domain/assessment.js";
import { CurriculumSchema } from "../domain/curriculum.js";
import { DraftsSchema } from "../domain/drafts.js";
import { lessonStepIds, LocalApiLessonSchema } from "../domain/local-api.js";
import { PublicExerciseSchema, validatePublicPractice } from "../domain/practice.js";
import { LearnerProfileSchema } from "../domain/profile.js";
import { PUBLISH_ALGORITHM_VERSION, PublishIntentSchema, PublishReceiptSchema } from "../domain/publish.js";
import type { PublishIntent, PublishReceipt } from "../domain/publish.js";
import { GenerateRequestSchema } from "../domain/request.js";
import type { GenerateRequest } from "../domain/request.js";
import { SourcePackError } from "../domain/source-pack.js";
import type { SourcePack } from "../domain/source-pack.js";
import { BibliographySchema, TextbookManifestSchema, textbookResources, validateTextbookManifest } from "../domain/textbook.js";
import type { TextbookManifest } from "../domain/textbook.js";
import { normalizeReviewedText, VerificationReportSchema } from "../domain/verification.js";
import { SCHEMA_VERSION } from "../domain/wire.js";
import type { JsonValue, Provider } from "../providers/port.js";
import { createAssessmentStage } from "./assessment.js";
import type { AssessmentStageOptions } from "./assessment.js";
import { canonicalJson, digestJson, sha256 } from "./canonical-json.js";
import { readCommittedCheckpoint, runLeasedPublicationStages } from "./checkpoints.js";
import type { CheckpointPayload } from "./checkpoints.js";
import { createFoundationStages, prepareProfiledStudy } from "./curriculum.js";
import type { CurriculumPipelineOptions } from "./curriculum.js";
import { createDraftStage } from "./drafts.js";
import { prepareStudyInput } from "./intake.js";
import { CheckpointError, validateOutputPaths, withPublicationLease } from "./output-lease.js";
import type { OutputPaths } from "./output-lease.js";
import { lessonChapterMarkdown, renderBundle } from "./render.js";
import { assertArtifact, entry, hasPrivateDirectory, parseArtifact, readArtifact, writeArtifact } from "./stage-files.js";
import { createVerificationStage } from "./verification.js";

const manifestName = "manifest.json";
const receiptName = "06-publish.json";
const assetDirectories = ["chapters", "exercises", "quizzes"] as const;

function refused(): never {
  throw new CheckpointError("PUBLISHED_OUTPUT");
}

function jsonBytes(value: JsonValue): Buffer {
  return Buffer.from(canonicalJson(value) + "\n");
}

async function requiredArtifact(path: string): Promise<Buffer> {
  await assertArtifact(path);
  return await readArtifact(path) ?? refused();
}

/** Compare exact contents without traversing arbitrary filenames or symlink directories. */
async function requireEntries(path: string, names: readonly string[]) {
  if (!await hasPrivateDirectory(path)) refused();
  const dir = await opendir(path).catch(() => { throw new CheckpointError("OUTPUT_IO"); });
  const expected = new Set(names);
  for await (const { name } of dir) {
    if (!expected.delete(name)) refused();
  }
  if (expected.size !== 0) refused();
}

async function inspectBundle(dir: string) {
  if (!await hasPrivateDirectory(dir)) throw new CheckpointError("NOT_PUBLISHED");
  const bytes = await requiredArtifact(join(dir, manifestName));
  const result = TextbookManifestSchema.safeParse(parseArtifact(bytes));
  if (!result.success || !validateTextbookManifest(result.data) || !bytes.equals(jsonBytes(result.data))) refused();
  const manifest = result.data;
  await requireEntries(dir, [manifestName, "sources.json", "verification.json", ...assetDirectories]);
  for (const folder of assetDirectories) {
    const ext = folder === "chapters" ? "md" : "json";
    await requireEntries(join(dir, folder), manifest.chapters.map(({ id }) => `${id}.${ext}`));
  }

  const resources = new Map<string, Buffer>();
  for (const ref of textbookResources(manifest)) {
    const data = await requiredArtifact(join(dir, ref.path));
    if (sha256(data) !== ref.sha256) refused();
    resources.set(ref.path, data);
  }
  return { ...decodeBundle(manifest, resources), manifestDigest: sha256(bytes) };
}

function decodeBundle(manifest: TextbookManifest, resources: ReadonlyMap<string, Buffer>) {
  const sourceList = BibliographySchema.safeParse(parseArtifact(resources.get(manifest.sources.path)!));
  const verification = VerificationReportSchema.safeParse(parseArtifact(resources.get(manifest.verification.path)!));
  if (!sourceList.success || !verification.success || verification.data.status !== "passed") refused();
  const sources = new Map(sourceList.data.sources.map((source) => [source.id, source]));
  const sections = new Map(manifest.chapters.flatMap(({ id, sections }) =>
    sections.map((section) => [section.id, { chapterId: id, objectiveId: section.objectiveId, conceptId: section.conceptId }] as const)));
  const claims = new Map(verification.data.claims.map((claim) => [claim.id, claim]));
  if (sources.size !== sourceList.data.sources.length || claims.size !== verification.data.claims.length) refused();
  const coveredSections = new Set<string>();
  for (const claim of claims.values()) {
    if (sections.get(claim.sectionId)?.chapterId !== claim.chapterId
        || sources.get(claim.sourceId)?.locator !== claim.locator) refused();
    coveredSections.add(claim.sectionId);
  }
  if (coveredSections.size !== sections.size) refused();

  const content: TextbookContent = { manifest, chapters: [], quizzes: [], exercises: [] };
  for (const chapter of manifest.chapters) {
    const quiz = QuizSchema.safeParse(parseArtifact(resources.get(chapter.quiz.path)!));
    const exercise = PublicExerciseSchema.safeParse(parseArtifact(resources.get(chapter.exercise.path)!));
    if (!quiz.success || !exercise.success || quiz.data.chapterId !== chapter.id
        || !validatePublicPractice(exercise.data, chapter)) refused();
    const itemIds = new Set<string>();
    for (const { id, objectiveId, correctIndex, options, claimIds, conceptIds } of quiz.data.items) {
      if (canonicalJson(conceptIds) !== canonicalJson([...new Set(claimIds.map((key) => sections.get(claims.get(key)?.sectionId ?? "")?.conceptId ?? ""))])
          || itemIds.has(id) || !chapter.objectiveIds.includes(objectiveId) || options[correctIndex] === undefined
          || new Set(options.map((option) => normalizeReviewedText(option).toLowerCase())).size !== options.length
          || new Set(claimIds).size !== claimIds.length || !claimIds.every((id) => {
            const claim = claims.get(id);
            return claim?.chapterId === chapter.id && sections.get(claim.sectionId)?.objectiveId === objectiveId;
          })) refused();
      itemIds.add(id);
    }
    content.chapters.push({ id: chapter.id, markdown: resources.get(chapter.markdown.path)!.toString("utf8") });
    content.quizzes.push(quiz.data);
    content.exercises.push(exercise.data);
  }
  return { content, sources, claims: verification.data.claims };
}

async function readPublishedBundle(out: string, expectedDigest?: string) {
  const safeOut = await validateOutputPaths({ out });
  const bundle = await inspectBundle(join(safeOut, "bundle"));
  if (expectedDigest !== undefined && bundle.manifestDigest !== expectedDigest) refused();
  return bundle;
}

/** Open an atomic bundle without acquiring a writer lease or changing OUT. */
export async function readTextbookContent(out: string, expectedDigest?: string): Promise<TextbookContent> {
  return (await readPublishedBundle(out, expectedDigest)).content;
}

async function resolveReviewedInput(request: GenerateRequest, sources?: string) {
  const input = await prepareStudyInput({ ...request, sources });
  return input.request.pack.digest === request.pack.digest ? input : undefined;
}

async function publishedPack(out: string, sources?: string) {
  const study = join(out, ".study");
  const stages = join(study, "stages");
  if (!await hasPrivateDirectory(study) || !await hasPrivateDirectory(stages)) return undefined;
  const checkpoint = await readCommittedCheckpoint(stages, "request", 0, GenerateRequestSchema);
  if (!checkpoint) return undefined;
  try {
    return (await resolveReviewedInput(checkpoint.payload, sources))?.pack;
  } catch (error) {
    // A published book remains readable if its source pack has been moved or replaced.
    if (error instanceof SourcePackError) return undefined;
    throw error;
  }
}

export async function readTextbookLesson(out: string, expectedDigest?: string, sources?: string) {
  const bundle = await readPublishedBundle(out, expectedDigest);
  return projectLesson(bundle, await publishedPack(out, sources));
}

function lessonQuizQuestion(question: string, outcome: string): string {
  const literal = outcome.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = question.split(new RegExp(`(?<!\\S)목표: ${literal}(?!\\S)`, "u"));
  if (parts.length === 1) return question;
  const prompt = parts.map((part) => part.trim()).filter(Boolean).join(" ");
  const legacyLead = "다음 목표를 검토할 때,";
  if (prompt.startsWith(legacyLead)) {
    return objectiveQuizQuestion(outcome, prompt.slice(legacyLead.length).trimStart() || undefined);
  }
  return prompt || objectiveQuizQuestion(outcome);
}

function projectLesson({ content, sources, claims }: ReturnType<typeof decodeBundle>, pack?: SourcePack) {
  const byId = new Map(pack?.objectives.map(({ id, outcome }) => [id, { id, outcome }]));
  const targets = new Map(content.manifest.chapters.map(({ id, title }) => [id, { text: title, stepId: lessonStepIds(id).content }]));
  return LocalApiLessonSchema.parse({
    chapters: content.chapters.map(({ id, markdown }, i) => {
      const chapter = content.manifest.chapters[i];
      const quiz = content.quizzes[i];
      const spec = content.exercises[i];
      const steps = lessonStepIds(id);
      const objectives = chapter.objectiveIds.map((id) => byId.get(id));
      const hasObjectives = objectives.every((objective) => objective !== undefined);
      const { sections, ...introduction } = lessonChapterMarkdown(chapter, markdown, claims, sources, targets, hasObjectives);
      const items = publicQuizItems(quiz);
      if (hasObjectives) {
        for (const item of items) item.question = lessonQuizQuestion(item.question, byId.get(item.objectiveId)!.outcome);
      }
      return {
        id, title: chapter.title, ...introduction,
        ...(hasObjectives && { objectives }),
        steps: [
          { type: "content", id: steps.content, markdown, sections },
          { type: "quiz", id: steps.quiz, quizId: quiz.chapterId, items },
          { type: "exercise", id: steps.exercise, exerciseId: spec.id, spec },
        ],
      };
    }),
  });
}

const draftStages = [
  ["request", GenerateRequestSchema], ["profile", LearnerProfileSchema], ["curriculum", CurriculumSchema],
  ["drafts", DraftsSchema], ["verification", VerificationReportSchema], ["assessments", AssessmentsSchema],
] as const;

/** Read only the committed generation approved for review. No provider, vault, or publication lease is needed. */
export async function readDraftLesson(stagesDir: string, pendingDigest: string, sources?: string) {
  if (!await hasPrivateDirectory(stagesDir)) return undefined;
  const outputs = new Map<string, CheckpointPayload>();
  const identities: CheckpointMeta[] = [];
  for (const [i, [id, schema]] of draftStages.entries()) {
    const checkpoint = await readCommittedCheckpoint<CheckpointPayload>(stagesDir, id, i, schema);
    if (!checkpoint) return undefined;
    outputs.set(id, checkpoint.payload);
    identities.push(checkpoint.meta);
  }
  if (digestJson(identities) !== pendingDigest) return undefined;

  // The request checkpoint identifies the reviewed source pack by digest. Custom
  // selectors are resolved like the original intake, without re-reading a profile.
  const request = GenerateRequestSchema.parse(outputs.get("request"));
  const input = await resolveReviewedInput(request, sources);
  if (!input) return undefined;
  const { manifest, files } = renderBundle(input, outputs);
  return projectLesson(decodeBundle(manifest, files), input.pack);
}

export async function readTextbook(out: string): Promise<TextbookManifest> {
  return (await readTextbookContent(out)).manifest;
}

/** Inspect a completed OUT, binding even a self-consistent bundle to its recorded receipt. */
export async function inspectPublishedTextbook(out: string): Promise<TextbookContent> {
  const safeOut = await validateOutputPaths({ out });
  const study = join(safeOut, ".study");
  const stages = join(study, "stages");
  if (!await hasPrivateDirectory(study) || !await hasPrivateDirectory(stages)) throw new CheckpointError("NOT_PUBLISHED");
  const path = join(stages, receiptName);
  const bytes = await readArtifact(path, 4096);
  if (!bytes) {
    if (await entry(path)) refused();
    throw new CheckpointError("NOT_PUBLISHED");
  }
  const receipt = PublishReceiptSchema.safeParse(parseArtifact(bytes));
  if (!receipt.success) refused();
  return readTextbookContent(safeOut, receipt.data.manifestDigest);
}

export type PublishPhase = "before-rename" | "after-rename";
export interface TextbookPipelineOptions extends CurriculumPipelineOptions, AssessmentStageOptions {
  /** Test/embedding seam, runs under the output lease on either side of the atomic rename. */
  readonly onPublishPhase?: (phase: PublishPhase) => void | Promise<void>;
}

async function writeBundle(
  study: string,
  destination: string,
  manifest: TextbookManifest,
  files: ReadonlyMap<string, Buffer>,
  intent: PublishIntent,
  onPublishPhase: TextbookPipelineOptions["onPublishPhase"],
) {
  const staging = await mkdtemp(join(study, "publish-")).catch(() => { throw new CheckpointError("OUTPUT_IO"); });
  let renamed = false;
  try {
    for (const directory of assetDirectories) {
      await mkdir(join(staging, directory), { mode: 0o700 }).catch(() => { throw new CheckpointError("OUTPUT_IO"); });
    }

    // Only files listed in the internally generated manifest reach staging.
    // Write manifest last, then independently verify staged bytes before exposure.
    const refs = textbookResources(manifest);
    if (!validateTextbookManifest(manifest) || files.size !== refs.length + 1) refused();
    for (const { path } of refs) {
      const bytes = files.get(path);
      if (!bytes) refused();
      await writeArtifact(join(staging, path), bytes);
    }
    const manifestBytes = files.get(manifestName);
    if (!manifestBytes) refused();
    await writeArtifact(join(staging, manifestName), manifestBytes);
    if ((await inspectBundle(staging)).manifestDigest !== intent.manifestDigest) refused();

    await writeArtifact(join(study, "publish-intent.json"), jsonBytes(intent));
    if (onPublishPhase) {
      await onPublishPhase("before-rename");
      if ((await inspectBundle(staging)).manifestDigest !== intent.manifestDigest) refused();
    }
    if (await entry(destination)) refused();
    await rename(staging, destination).catch(() => { throw new CheckpointError("OUTPUT_IO"); });
    renamed = true;
    await onPublishPhase?.("after-rename");
  } finally {
    // Only remove the private temp directory created by this invocation.
    // SIGKILL may leave an inert hidden staging directory; it is never reused.
    if (!renamed) await rm(staging, { recursive: true, force: true }).catch(() => {});
  }
}

async function hasPublished({ out, stagesDir }: OutputPaths): Promise<boolean> {
  const receiptPath = join(stagesDir, receiptName);
  await assertArtifact(receiptPath);
  const published = await hasPrivateDirectory(join(out, "bundle"));
  // A missing tree with a receipt is damaged, not an unfinished publish.
  if (!published && await entry(receiptPath)) refused();
  return published;
}

type StageObserver = (id: string, completed: number, total: number, upstream: readonly CheckpointMeta[]) => Promise<void>;

/** Prepare one complete generation, without claiming or mutating OUT. */
async function prepareTextbookWork(
  options: TextbookPipelineOptions,
  provider?: Provider,
  onStage?: StageObserver,
) {
  const { input, selected, profile, out, vault } = await prepareProfiledStudy(options, provider);
  const stages = [
    ...createFoundationStages(input, selected, { ...options, profile }),
    createDraftStage(input, selected, options),
    createVerificationStage(input),
    createAssessmentStage(input, selected, options),
  ];
  async function run(paths: OutputPaths) {
    const total = stages.length + 1;
    const published = await hasPublished(paths);
    const { outputs, reused, executed, identities } = await runLeasedPublicationStages(
      paths, stages, published, onStage && ((id, completed, upstream) => onStage(id, completed, total, upstream)),
      vault !== undefined,
    );
    await onStage?.("publish", stages.length, total, identities);
    const { out, stagesDir } = paths;
    const study = dirname(stagesDir);
    const destination = join(out, "bundle");
    const receiptPath = join(stagesDir, receiptName);
    const intentPath = join(study, "publish-intent.json");
    const recordedIntent = published ? await requiredArtifact(intentPath) : undefined;
    const previousIntent = recordedIntent && PublishIntentSchema.safeParse(parseArtifact(recordedIntent));
    if (previousIntent && !previousIntent.success) refused();
    const algorithmVersion = previousIntent?.data.algorithmVersion ?? PUBLISH_ALGORITHM_VERSION;
    function render(literalChapterLinks = false) {
      const book = renderBundle(input, outputs, algorithmVersion, { literalChapterLinks });
      return { ...book, manifestDigest: sha256(book.files.get(manifestName) ?? refused()) };
    }
    let book = render();
    if (previousIntent?.data.algorithmVersion === 2 && book.manifestDigest !== previousIntent.data.manifestDigest) {
      // Earlier v2 publications escaped file links in authored prose. The recorded
      // intent must match the exact re-rendered bytes under the same upstream proof.
      book = render(true);
    }
    const { manifest, files, manifestDigest } = book;
    const intent: PublishIntent = {
      schemaVersion: SCHEMA_VERSION,
      algorithmVersion,
      upstreamDigest: digestJson(identities),
      manifestDigest,
    };
    const receipt: PublishReceipt = { ...intent, status: "published" };
    const expectedReceipt = jsonBytes(receipt);
    await assertArtifact(receiptPath);
    if (recordedIntent) {
      if (!recordedIntent.equals(jsonBytes(intent))) refused();
      if ((await inspectBundle(destination)).manifestDigest !== intent.manifestDigest) refused();

      // Post-rename kill leaves no receipt; any existing receipt must match the intent.
      if (await entry(receiptPath)) {
        const recorded = await requiredArtifact(receiptPath);
        if (!PublishReceiptSchema.safeParse(parseArtifact(recorded)).success || !recorded.equals(expectedReceipt)) refused();
      } else {
        await writeArtifact(receiptPath, expectedReceipt);
      }
      reused.push("publish");
    } else {
      if (await entry(receiptPath)) refused();
      await writeBundle(study, destination, manifest, files, intent, options.onPublishPhase);
      await writeArtifact(receiptPath, expectedReceipt);
      executed.push("publish");
    }
    outputs.set("publish", receipt);
    return {
      manifest, manifestPath: join(destination, manifestName), receipt,
      outputs: outputs as ReadonlyMap<string, CheckpointPayload>,
      reused: reused as readonly string[], executed: executed as readonly string[],
    };
  }
  return { out, vault, run };
}

/** Stage and publish an offline textbook without starting a job service or a CLI process. */
export async function runTextbookPipeline(options: TextbookPipelineOptions, provider?: Provider) {
  const { out, vault, run } = await prepareTextbookWork(options, provider);
  return withPublicationLease({ ...options, out, vault }, run);
}

/** Internal job worker entry point. The service owns the lifetime of the OUT lease. */
export async function runLeasedTextbookPipeline(
  paths: OutputPaths,
  options: TextbookPipelineOptions,
  provider?: Provider,
  onStage?: StageObserver,
) {
  const { run } = await prepareTextbookWork(options, provider, onStage);
  return run(paths);
}
