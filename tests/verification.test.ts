import { lstat, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import {
  createDraftStage, createFoundationStages, createMockProvider, createVerificationStage, CurriculumSchema,
  DraftProviderInputSchema, DraftsSchema, prepareStudyInput, runCheckpointStages, VerificationReportSchema, verifyDrafts,
} from "@study-builder/core";
import type { CheckpointStage, DraftProposal, Drafts, Provider } from "@study-builder/core";

const outlineProvider = createMockProvider();
const blockedError = { code: "VERIFICATION_FAILED", stage: "verification" };
const failedReportPath = join(".study", "reports", "verification.failed.json");
const stagePath = join(".study", "stages", "04-verification.json");
const firstSection = { chapterId: "chapter-1", sectionId: "chapter-1-section-1" };
const secondSection = { chapterId: "chapter-1", sectionId: "chapter-1-section-2" };
const firstClaim = { ...firstSection, id: "chapter-1-section-1-block-1" };
const canary = "synthetic-false-prose-canary-S07";
const fetchTrap = vi.fn(() => { throw new Error("unexpected network"); });
let out: string;
let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "study-verification-"));
  out = join(dir, "out");
  vi.stubGlobal("fetch", fetchTrap);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  fetchTrap.mockClear();
  await rm(dir, { recursive: true, force: true });
});

type EditProposal = (proposal: DraftProposal) => void;
type EditDrafts = (drafts: Drafts) => void;
type ProposalBlock = DraftProposal["sections"][number]["blocks"][number];
type ClaimProposal = Extract<ProposalBlock, { kind: "claim" }>;

function claimAt(proposal: DraftProposal, section: number, block = 0): ClaimProposal {
  const candidate = proposal.sections[section].blocks[block];
  if (candidate?.kind !== "claim") throw new Error("test fixture claim missing");
  return candidate;
}

// The verification oracle is independent of the real generator's draft selections.
function providerFor(edit?: EditProposal) {
  const generate = vi.fn<Provider["generate"]>(async (request, signal) => {
    if (request.stage === "outline") return outlineProvider.generate(request, signal);
    if (request.stage !== "draft") throw new Error("unexpected downstream provider call");
    const { chapterId, sections, facts } = DraftProviderInputSchema.parse(request.input);
    const proposal: DraftProposal = {
      chapterId,
      sections: sections.map(({ id, conceptId }) => ({
        id,
        blocks: [
          ...facts.filter((fact) => fact.conceptId === conceptId).map(({ id, sourceId, statement }) => ({
            kind: "claim" as const, factId: id, sourceId, statement,
          })),
          { kind: "illustration", prompt: "가상 서비스에서 어떤 선택을 할지 이야기해 봅니다." },
        ],
      })),
    };
    if (chapterId === "chapter-1") edit?.(proposal);
    return JSON.stringify(proposal);
  });
  return { generate };
}

function downstream(id: string) {
  return {
    id,
    schemaVersion: 1,
    algorithmVersion: 1,
    schema: z.strictObject({ schemaVersion: z.literal(1) }),
    run: vi.fn(() => ({ schemaVersion: 1 as const })),
  } satisfies CheckpointStage;
}

async function setup(options: { editProposal?: EditProposal; editDrafts?: EditDrafts } = {}) {
  const input = await prepareStudyInput({ topic: "MSA" });
  const provider = providerFor(options.editProposal);
  const draft = createDraftStage(input, provider);
  const draftStage = options.editDrafts ? {
    ...draft,
    async run(context: Parameters<typeof draft.run>[0]) {
      const output = DraftsSchema.parse(await draft.run(context));
      options.editDrafts!(output);
      return output;
    },
  } : draft;
  const next = [downstream("assessments"), downstream("publish")];
  const stages = [...createFoundationStages(input, provider), draftStage, createVerificationStage(input), ...next];
  return {
    input, provider, next,
    run: (resume = false) => runCheckpointStages({ out, topic: input.request.topic, resume }, stages),
  };
}

async function expectFailure(setupResult: Awaited<ReturnType<typeof setup>>) {
  const { next, provider, run } = setupResult;
  const observed = run();
  await expect(observed).rejects.toMatchObject(blockedError);
  const error: unknown = await observed.catch((caught: unknown) => caught);
  expect(String(error)).not.toContain(canary);
  expect(error).not.toHaveProperty("cause");
  for (const stage of next) expect(stage.run).not.toHaveBeenCalled();
  expect(provider.generate.mock.calls.map(([request]) => [request.stage, request.repair])).toEqual([
    ["outline", undefined], ["draft", undefined], ["draft", undefined],
  ]);
  expect(fetchTrap).not.toHaveBeenCalled();

  const bytes = await readFile(join(out, failedReportPath), "utf8");
  expect(bytes).not.toContain(canary);
  await expect(readFile(join(out, stagePath))).rejects.toMatchObject({ code: "ENOENT" });
  await expect(lstat(join(out, "bundle"))).rejects.toMatchObject({ code: "ENOENT" });
  const report = VerificationReportSchema.parse(JSON.parse(bytes));
  expect(report.status).toBe("failed");
  return report;
}

describe("independent verification", () => {
  it("covers every factual block exactly once with source-pack locators and no network", async () => {
    const { input, next, provider, run } = await setup();
    const result = await run();
    const drafts = DraftsSchema.parse(result.outputs.get("drafts"));
    const report = VerificationReportSchema.parse(result.outputs.get("verification"));
    const expected = drafts.chapters.flatMap(({ id: chapterId, sections }) =>
      sections.flatMap(({ id: sectionId, blocks }) => blocks.flatMap((block) => {
        if (block.kind !== "claim") return [];
        const source = input.pack.sources.find(({ id }) => id === block.sourceId)!;
        expect(input.pack.facts.find(({ id }) => id === block.factId)?.sourceId).toBe(source.id);
        return [{
          chapterId, sectionId, id: block.id, factId: block.factId, sourceId: source.id,
          locator: source.locator, status: "supported", reason: "MATCHED_REVIEWED_FACT",
        }];
      })),
    );
    expect(expected).toHaveLength(input.pack.facts.length);
    expect(report).toMatchObject({ status: "passed", scope: "local-pack-correspondence", pack: input.request.pack, issues: [] });
    expect(report.claims).toHaveLength(expected.length);
    expect(report.claims).toEqual(expect.arrayContaining(expected.map((claim) => expect.objectContaining(claim))));
    expect(JSON.parse(await readFile(join(out, stagePath), "utf8"))).toEqual(report);
    await expect(readFile(join(out, failedReportPath))).rejects.toMatchObject({ code: "ENOENT" });
    expect(provider.generate).toHaveBeenCalledTimes(3);
    expect(fetchTrap).not.toHaveBeenCalled();
    for (const stage of next) expect(stage.run).toHaveBeenCalledTimes(1);
  });

  it("accepts canonical Unicode equivalence and whitespace only", async () => {
    const { run } = await setup({ editProposal(proposal) {
      const claim = claimAt(proposal, 0);
      claim.statement = `  ${claim.statement.normalize("NFD").replaceAll(" ", " \t\n ")}  `;
    } });
    const report = VerificationReportSchema.parse((await run()).outputs.get("verification"));
    expect(report.status).toBe("passed");
    expect(report.claims).toContainEqual(expect.objectContaining({
      ...firstClaim, status: "supported", reason: "MATCHED_REVIEWED_FACT",
    }));
  });

  it.each([
    {
      name: "a negated claim citing the reviewed source",
      reason: "TEXT_MISMATCH",
      edit(proposal) {
        const claim = claimAt(proposal, 0);
        claim.statement = claim.statement.replace("가리킨다", "가리키지 않는다");
      },
    },
    {
      name: "an unknown source",
      reason: "UNKNOWN_SOURCE",
      edit(proposal) { claimAt(proposal, 0).sourceId = "unreviewed-source"; },
    },
    {
      name: "an unknown fact",
      reason: "UNKNOWN_FACT",
      edit(proposal) { claimAt(proposal, 0).factId = "unreviewed-fact"; },
    },
    {
      name: "an uncited fact",
      reason: "MISSING_CITATION",
      edit(proposal) { delete claimAt(proposal, 0).sourceId; },
    },
    {
      name: "a fabricated locator",
      reason: "UNKNOWN_LOCATOR",
      edit(proposal) { claimAt(proposal, 0).locator = canary; },
    },
    {
      name: "a different source that really exists in the reviewed pack",
      reason: "SOURCE_MISMATCH",
      edit(proposal) { claimAt(proposal, 0).sourceId = claimAt(proposal, 1).sourceId; },
    },
    {
      name: "an exact reviewed statement for the wrong concept",
      reason: "OFF_CONCEPT",
      edit(proposal) { proposal.sections[0].blocks[0] = { ...claimAt(proposal, 1) }; },
    },
  ] satisfies { name: string; reason: string; edit: EditProposal }[])("blocks $name and localizes the claim", async ({ reason, edit }) => {
    const report = await expectFailure(await setup({ editProposal: edit }));
    expect(report.claims).toContainEqual(expect.objectContaining({
      ...firstClaim, status: "unsupported", reason,
    }));
  });

  it("blocks an unsupported second claim even if the section contains a supported claim", async () => {
    const report = await expectFailure(await setup({ editProposal(proposal) {
      // Swap in another plausible statement about the same focus, retaining this fact's reviewed IDs.
      claimAt(proposal, 1, 1).statement = `${claimAt(proposal, 1, 0).statement} ${canary}`;
    } }));
    expect(report.claims).toEqual(expect.arrayContaining([
      expect.objectContaining({ ...secondSection, id: "chapter-1-section-2-block-1", status: "supported" }),
      expect.objectContaining({
        ...secondSection, id: "chapter-1-section-2-block-2", status: "unsupported", reason: "TEXT_MISMATCH",
      }),
    ]));
  });

  it("blocks a scenario-only section and identifies the missing focus coverage", async () => {
    const report = await expectFailure(await setup({ editProposal(proposal) {
      proposal.sections[0].blocks = proposal.sections[0].blocks.filter((block) => block.kind === "illustration");
    } }));
    expect(report.claims).not.toContainEqual(expect.objectContaining(firstSection));
    expect(report.issues).toContainEqual(expect.objectContaining({
      ...firstSection, reason: "NO_SUPPORTED_FOCUS_CLAIM",
    }));
  });

  it("rechecks a failed verification on resume without re-running earlier provider stages", async () => {
    const result = await setup({ editProposal(proposal) { delete claimAt(proposal, 0).sourceId; } });
    await expectFailure(result);
    const firstBytes = await readFile(join(out, failedReportPath));
    await expect(result.run(true)).rejects.toMatchObject(blockedError);
    expect(await readFile(join(out, failedReportPath))).toEqual(firstBytes);
    expect(result.provider.generate).toHaveBeenCalledTimes(3);
    for (const stage of result.next) expect(stage.run).not.toHaveBeenCalled();
    await expect(lstat(join(out, "bundle"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("independently rejects a missing section even after a wire-valid draft checkpoint", async () => {
    const report = await expectFailure(await setup({ editDrafts(drafts) {
      drafts.chapters[0].sections.shift();
    } }));
    expect(report.issues).toContainEqual(expect.objectContaining({
      ...firstSection, reason: "MISSING_SECTION",
    }));
  });

  it.each([
    {
      name: "no draft chapters",
      edit(drafts) { drafts.chapters = []; },
      issues: [
        { chapterId: firstSection.chapterId, reason: "MISSING_CHAPTER" },
        { ...firstSection, reason: "MISSING_SECTION" },
        { ...secondSection, reason: "MISSING_SECTION" },
      ],
    },
    {
      name: "no sections in a chapter",
      edit(drafts) { drafts.chapters[0].sections = []; },
      issues: [
        { ...firstSection, reason: "MISSING_SECTION" },
        { ...secondSection, reason: "MISSING_SECTION" },
      ],
    },
    {
      name: "no blocks in a section",
      edit(drafts) { drafts.chapters[0].sections[0].blocks = []; },
      issues: [{ ...firstSection, reason: "NO_SUPPORTED_FOCUS_CLAIM" }],
    },
    {
      name: "a malformed block",
      edit(drafts) { Object.assign(drafts.chapters[0].sections[0].blocks[0], { kind: canary }); },
      issues: [{ ...firstSection, reason: "INVALID_DRAFTS" }],
    },
  ] satisfies { name: string; edit: EditDrafts; issues: unknown[] }[])(
    "localizes $name against the authoritative curriculum",
    async ({ edit, issues }) => {
      const { input, run } = await setup();
      const { outputs } = await run();
      const curriculum = CurriculumSchema.parse(outputs.get("curriculum"));
      const drafts = DraftsSchema.parse(outputs.get("drafts"));
      edit(drafts);
      expect(DraftsSchema.safeParse(drafts).success).toBe(false);

      const report = VerificationReportSchema.parse(verifyDrafts(curriculum, drafts, input.pack));
      expect(report).toMatchObject({ status: "failed" });
      expect(report.issues).toEqual(expect.arrayContaining(issues));
      expect(JSON.stringify(report)).not.toContain(canary);
    },
  );

  it("reports orphaned claims in an unexpected section", async () => {
    const report = await expectFailure(await setup({ editDrafts(drafts) {
      drafts.chapters[0].sections[0].id = "orphan-section";
    } }));
    expect(report.issues).toContainEqual(expect.objectContaining({
      chapterId: "chapter-1", sectionId: "orphan-section", reason: "UNEXPECTED_SECTION",
    }));
    expect(report.claims).toContainEqual(expect.objectContaining({
      ...firstClaim, sectionId: "orphan-section", status: "unsupported", reason: "ORPHANED_CLAIM",
    }));
  });
});
