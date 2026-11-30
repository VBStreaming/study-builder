import { conceptDictionary, UnknownConceptError } from "../domain/concept-references.js";
import { join } from "node:path";
import { z } from "zod";
import { CurriculumSchema } from "../domain/curriculum.js";
import type { Curriculum } from "../domain/curriculum.js";
import { DraftBlockSchema, DraftChapterSchema, DraftSectionSchema, DraftsSchema } from "../domain/drafts.js";
import type { DraftBlock } from "../domain/drafts.js";
import type { SourcePack } from "../domain/source-pack.js";
import { normalizeReviewedText, VerificationReportSchema } from "../domain/verification.js";
import type { CheckedClaim, UnsupportedClaim, VerificationIssue, VerificationReport } from "../domain/verification.js";
import { SCHEMA_VERSION } from "../domain/wire.js";
import { canonicalJson, digestJson } from "./canonical-json.js";
import type { CheckpointStage } from "./checkpoints.js";
import type { StudyInput } from "./intake.js";
import { CheckpointError } from "./output-lease.js";
import { ensurePrivateDirectory, writeArtifact } from "./stage-files.js";

type ClaimBlock = Extract<DraftBlock, { kind: "claim" }>;
type Sources = ReadonlyMap<string, SourcePack["sources"][number]>;
type Facts = ReadonlyMap<string, SourcePack["facts"][number]>;

// Missing collections are diagnosed against the authoritative curriculum
// instead of treated like an unidentified malformed artifact. The durable
// draft contract still requires all three collections to be nonempty.
const diagnosticDraftsSchema = DraftsSchema.extend({
  chapters: z.array(DraftChapterSchema.extend({
    sections: z.array(DraftSectionSchema.extend({
      blocks: z.array(DraftBlockSchema).max(8),
    })).max(2),
  })).max(2),
});

function localizeMalformedDraft(curriculum: Curriculum, error: z.ZodError): VerificationIssue[] {
  const issues = new Map<string, VerificationIssue>();
  for (const { path } of error.issues.slice(0, 16)) {
    const chapter = path[0] === "chapters" && typeof path[1] === "number"
      ? curriculum.chapters[path[1]] : undefined;
    const section = path[2] === "sections" && typeof path[3] === "number"
      ? chapter?.sections[path[3]] : undefined;
    const key = section?.id ?? chapter?.id ?? "";
    issues.set(key, {
      ...(chapter ? { chapterId: chapter.id } : {}),
      ...(section ? { sectionId: section.id } : {}),
      reason: "INVALID_DRAFTS",
    });
  }
  return [...issues.values()];
}

function checkClaim(
  block: ClaimBlock,
  location: { chapterId: string; sectionId: string },
  focus: string | undefined,
  expectedBlockId: string,
  duplicate: boolean,
  sources: Sources,
  facts: Facts,
): CheckedClaim {
  const { id, sourceId, factId, statement, locator } = block;
  const failure = (reason: UnsupportedClaim["reason"]): UnsupportedClaim => ({
    id, ...location, status: "unsupported", reason,
    ...(sourceId && sources.has(sourceId) ? { sourceId } : {}),
    ...(factId && facts.has(factId) ? { factId } : {}),
  });
  if (duplicate) return failure("DUPLICATE_CLAIM");
  if (!focus || id !== expectedBlockId) return failure("ORPHANED_CLAIM");
  if (!sourceId || !factId) return failure("MISSING_CITATION");
  const source = sources.get(sourceId);
  if (!source) return failure("UNKNOWN_SOURCE");
  const fact = facts.get(factId);
  if (!fact) return failure("UNKNOWN_FACT");
  if (fact.sourceId !== sourceId) return failure("SOURCE_MISMATCH");
  if (!normalizeReviewedText(source.locator)
    || (locator !== undefined && normalizeReviewedText(locator) !== normalizeReviewedText(source.locator))) {
    return failure("UNKNOWN_LOCATOR");
  }
  if (fact.conceptId !== focus) return failure("OFF_CONCEPT");
  if (normalizeReviewedText(fact.statement) !== normalizeReviewedText(statement)) return failure("TEXT_MISMATCH");

  return { id, ...location, sourceId, factId, locator: source.locator, status: "supported", reason: "MATCHED_REVIEWED_FACT" };
}

/** Check reviewed statement correspondence, not URL availability or truth outside the local pack. */
export function verifyDrafts(curriculum: Curriculum, drafts: unknown, pack: SourcePack): VerificationReport {
  const basis = {
    schemaVersion: SCHEMA_VERSION,
    scope: "local-pack-correspondence",
    pack: { id: pack.id, version: pack.version, digest: digestJson(pack) },
  } as const;
  const parsed = diagnosticDraftsSchema.safeParse(drafts);
  if (!parsed.success) {
    return { ...basis, status: "failed", claims: [], issues: localizeMalformedDraft(curriculum, parsed.error) };
  }

  const dictionary = conceptDictionary(pack);
  try {
    dictionary.requireChapters(curriculum.chapters);
    dictionary.requireChapters(parsed.data.chapters);
  } catch (error) {
    if (!(error instanceof UnknownConceptError)) throw error;
    return { ...basis, status: "failed", claims: [], issues: [{ reason: error.code }] };
  }

  const sources = new Map(pack.sources.map((source) => [source.id, source]));
  const facts = new Map(pack.facts.map((fact) => [fact.id, fact]));
  const claims: CheckedClaim[] = [];
  const issues: VerificationIssue[] = [];
  const expectedChapters = new Map(curriculum.chapters.map((chapter) => [chapter.id, chapter]));
  const seenChapters = new Set<string>();
  const blockCounts = new Map<string, number>();
  for (const chapter of parsed.data.chapters) {
    for (const section of chapter.sections) {
      for (const { id } of section.blocks) blockCounts.set(id, (blockCounts.get(id) ?? 0) + 1);
    }
  }

  for (const [chapterIndex, { sections, ...draftChapter }] of parsed.data.chapters.entries()) {
    const chapterId = draftChapter.id;
    const original = expectedChapters.get(chapterId);
    const duplicate = seenChapters.has(chapterId);
    seenChapters.add(chapterId);
    if (duplicate) issues.push({ chapterId, reason: "DUPLICATE_CHAPTER" });
    else if (!original) issues.push({ chapterId, reason: "UNEXPECTED_CHAPTER" });
    else {
      const { sections: _sections, ...metadata } = original;
      if (curriculum.chapters[chapterIndex]?.id !== chapterId || canonicalJson(metadata) !== canonicalJson(draftChapter)) {
        issues.push({ chapterId, reason: "CHAPTER_METADATA_MISMATCH" });
      }
    }

    const expectedSections = new Map((duplicate ? [] : original?.sections ?? []).map((section) => [section.id, section]));
    const seenSections = new Set<string>();
    for (const [sectionIndex, { blocks, ...draftSection }] of sections.entries()) {
      const sectionId = draftSection.id;
      const location = { chapterId, sectionId };
      const expected = expectedSections.get(sectionId);
      const repeated = seenSections.has(sectionId);
      seenSections.add(sectionId);
      if (repeated) issues.push({ ...location, reason: "DUPLICATE_SECTION" });
      else if (!expected) issues.push({ ...location, reason: "UNEXPECTED_SECTION" });
      else if (original?.sections[sectionIndex]?.id !== sectionId || canonicalJson(expected) !== canonicalJson(draftSection)) {
        issues.push({ ...location, reason: "SECTION_METADATA_MISMATCH" });
      }

      let focusedSupport = false;
      for (const [index, block] of blocks.entries()) {
        const duplicateId = (blockCounts.get(block.id) ?? 0) > 1;
        if (block.kind === "claim") {
          const checked = checkClaim(block, location, repeated ? undefined : expected?.conceptId,
            `${sectionId}-block-${index + 1}`, duplicateId, sources, facts);
          claims.push(checked);
          focusedSupport ||= checked.status === "supported";
        } else if (duplicateId) {
          issues.push({ ...location, blockId: block.id, reason: "DUPLICATE_BLOCK" });
        }
      }
      if (expected && !repeated && !focusedSupport) issues.push({ ...location, reason: "NO_SUPPORTED_FOCUS_CLAIM" });
    }
    for (const sectionId of expectedSections.keys()) {
      if (!seenSections.has(sectionId)) issues.push({ chapterId, sectionId, reason: "MISSING_SECTION" });
    }
  }
  for (const [chapterId, chapter] of expectedChapters) {
    if (!seenChapters.has(chapterId)) {
      issues.push({ chapterId, reason: "MISSING_CHAPTER" });
      for (const { id: sectionId } of chapter.sections) issues.push({ chapterId, sectionId, reason: "MISSING_SECTION" });
    }
  }

  const supported = claims.filter((claim) => claim.status === "supported");
  return issues.length === 0 && supported.length > 0 && supported.length === claims.length
    ? { ...basis, status: "passed", claims: supported, issues: [] }
    : { ...basis, status: "failed", claims, issues };
}

export class VerificationError extends Error {
  readonly code = "VERIFICATION_FAILED";
  readonly stage = "verification";
  constructor() {
    super("VERIFICATION_FAILED");
    this.name = "VerificationError";
  }
}

/** A failed report is diagnostic only and can never act as a reusable stage checkpoint. */
export function createVerificationStage(input: StudyInput): CheckpointStage {
  const packIdentity = input.request.pack;
  return {
    id: "verification",
    schemaVersion: 1,
    algorithmVersion: 2,
    input: packIdentity,
    schema: VerificationReportSchema.refine((report) =>
      report.status === "passed" && canonicalJson(report.pack) === canonicalJson(packIdentity)),
    async run({ out, outputs }) {
      const curriculum = CurriculumSchema.safeParse(outputs.get("curriculum"));
      if (!curriculum.success) throw new CheckpointError("INVALID_STAGE_OUTPUT");
      const report = verifyDrafts(curriculum.data, outputs.get("drafts"), input.pack);
      if (report.status === "failed") {
        const reports = join(out, ".study", "reports");
        await ensurePrivateDirectory(reports);
        await writeArtifact(join(reports, "verification.failed.json"), Buffer.from(canonicalJson(report) + "\n"));
        if (report.issues.some(({ reason }) => reason === "UNKNOWN_CONCEPT_ID")) throw new UnknownConceptError();
        throw new VerificationError();
      }
      return report;
    },
  };
}
