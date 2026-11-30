import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createDraftStage, createFoundationStages, createMockProvider, CurriculumSchema,
  DraftProviderInputSchema, DraftsSchema, prepareStudyInput, runCheckpointStages,
} from "@study-builder/core";
import type { DraftProposal, LearnerProfile, Provider } from "@study-builder/core";

const colorsPack = fileURLToPath(new URL("../fixtures/packs/colors.v1.json", import.meta.url));
const draftPath = join(".study", "stages", "03-drafts.json");
const mock = createMockProvider();
let dir: string;
let out: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "study-drafts-"));
  out = join(dir, "out");
  vi.stubGlobal("fetch", () => { throw new Error("unexpected network"); });
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await rm(dir, { recursive: true, force: true });
});

interface TestRun {
  out?: string;
  topic?: string;
  sources?: string;
  vault?: string;
  profile?: LearnerProfile;
  resume?: boolean;
}

async function run(options: TestRun = {}, provider: Provider = mock) {
  const { topic = "MSA", sources, out: target = out, vault, resume, profile } = options;
  const input = await prepareStudyInput({ topic, sources });
  const result = await runCheckpointStages({ out: target, topic: input.request.topic, vault, resume }, [
    ...createFoundationStages(input, provider, { profile }),
    createDraftStage(input, provider),
  ]);
  return {
    ...result,
    curriculum: CurriculumSchema.parse(result.outputs.get("curriculum")),
    drafts: DraftsSchema.parse(result.outputs.get("drafts")),
  };
}

function localProvider() {
  return { generate: vi.fn<Provider["generate"]>(mock.generate) };
}

function draftCalls(provider: ReturnType<typeof localProvider>) {
  return provider.generate.mock.calls
    .map(([request]) => request)
    .filter(({ stage }) => stage === "draft");
}

async function expectNoDraft() {
  const stages = join(out, ".study", "stages");
  await expect(readFile(join(stages, "03-drafts.json"))).rejects.toMatchObject({ code: "ENOENT" });
  await expect(readFile(join(stages, "03-drafts.meta.json"))).rejects.toMatchObject({ code: "ENOENT" });
}

describe("chapter drafts", () => {
  it("uses a bounded draft call per chapter and preserves the curriculum and reviewed claim provenance", async () => {
    const provider = localProvider();
    const { drafts, curriculum, executed } = await run({}, provider);
    const { pack } = await prepareStudyInput({ topic: "MSA" });

    expect(executed).toEqual(["request", "profile", "curriculum", "drafts"]);
    expect(draftCalls(provider).map(({ input }) => DraftProviderInputSchema.parse(input).chapterId))
      .toEqual(curriculum.chapters.map(({ id }) => id));
    expect(drafts.chapters.map(({ sections, ...chapter }) => ({
      ...chapter, sections: sections.map(({ blocks: _blocks, ...section }) => section),
    }))).toEqual(curriculum.chapters);

    const blockIds = new Set<string>();
    for (const chapter of drafts.chapters) {
      for (const section of chapter.sections) {
        const claims = section.blocks.filter((block) => block.kind === "claim");
        expect(claims.length).toBeGreaterThan(0);
        for (const { factId, sourceId, statement } of claims) {
          expect(pack.facts).toContainEqual({ id: factId, sourceId, statement, conceptId: section.conceptId });
        }
        for (const block of section.blocks) {
          expect(blockIds.has(block.id)).toBe(false);
          blockIds.add(block.id);
        }
      }
    }
  });

  it("writes deterministic draft bytes and resumes without calling the provider", async () => {
    const provider = localProvider();
    const first = await run({}, provider);
    const secondOut = join(dir, "second-out");
    await run({ out: secondOut }, provider);
    expect(await readFile(join(out, draftPath))).toEqual(await readFile(join(secondOut, draftPath)));

    provider.generate.mockClear();
    const replay = await run({ resume: true }, provider);
    expect(replay.reused).toEqual(first.executed);
    expect(replay.drafts).toEqual(first.drafts);
    expect(provider.generate).not.toHaveBeenCalled();
  });

  it("uses a different local catalog rather than producing MSA drafts for every topic", async () => {
    const { drafts } = await run({ topic: "colors", sources: colorsPack });
    const claims = drafts.chapters.flatMap(({ sections }) => sections.flatMap(
      ({ blocks }) => blocks.flatMap((block) => block.kind === "claim" ? [block.factId] : []),
    ));
    expect([...new Set(claims)].sort()).toEqual(["hex-alpha-endpoints", "hex-component-order"]);
  });

  it("changes the illustrative prompt for a synthetic learner without sending private evidence", async () => {
    const provider = localProvider();
    const baseline = await run({}, provider);
    const vault = join(dir, "synthetic-vault");
    await mkdir(vault);
    const notePath = "20-Areas/canary-private-S06-note.md";
    const reason = "canary-private-S06-reason";
    const profile: LearnerProfile = {
      schemaVersion: 1,
      knowledge: [
        { conceptId: "rest", mastery: {
          level: "partial", confidence: 0.55, evidence: [{ notePath, concept: "rest", reason }],
        } },
      ],
      context: { projectKind: "loan-service", stack: ["spring"], infra: ["homelab"], supportingNotes: [notePath] },
    };
    provider.generate.mockClear();
    const changed = await run({ out: join(dir, "personalized"), vault, profile }, provider);

    const sent = draftCalls(provider);
    expect(sent).toHaveLength(2);
    expect(sent[0].input).toMatchObject({
      context: { projectKind: "loan-service", stack: ["spring"], infra: ["homelab"] },
      sections: expect.arrayContaining([expect.objectContaining({ conceptId: "rest", level: "partial" })]),
    });
    expect(JSON.stringify(sent)).not.toMatch(/canary-private-S06|supportingNotes|confidence|evidence|aliases/);
    const baselineSection = baseline.drafts.chapters[0].sections[0];
    const changedSection = changed.drafts.chapters[0].sections[0];
    const examples = (section: typeof changedSection) => section.blocks.flatMap(
      (block) => block.kind === "illustration" ? [block.prompt] : [],
    );
    expect(changedSection.mastery).toEqual(profile.knowledge[0].mastery);
    expect(examples(changedSection).length).toBeGreaterThan(0);
    expect(examples(changedSection)).not.toEqual(examples(baselineSection));
  });

  it("rejects untyped factual prose after one sanitized repair and writes no draft checkpoint", async () => {
    const canary = "canary-invalid-factual-body";
    const provider = localProvider();
    provider.generate.mockImplementation(async (request, signal) => {
      const output = await mock.generate(request, signal);
      if (request.stage !== "draft") return output;
      const proposal = JSON.parse(output) as DraftProposal;
      const [first, ...rest] = proposal.sections;
      const paragraph = { kind: "paragraph", markdown: canary };
      return JSON.stringify({ ...proposal, sections: [{ ...first, blocks: [...first.blocks, paragraph] }, ...rest] });
    });

    await expect(run({}, provider)).rejects.toMatchObject({
      code: "INVALID_STAGE_OUTPUT", stage: "draft", attempts: 2,
      message: "INVALID_STAGE_OUTPUT (draft, attempts=2)",
    });
    const sent = draftCalls(provider);
    expect(sent).toHaveLength(2);
    expect(sent[1].repair?.issues.length).toBeGreaterThan(0);
    expect(JSON.stringify(sent[1])).not.toContain(canary);
    await expectNoDraft();
  });

  it("rejects a removed section without repairing the semantic error or saving half the draft", async () => {
    const provider = localProvider();
    provider.generate.mockImplementation(async (request, signal) => {
      const raw = await mock.generate(request, signal);
      if (request.stage !== "draft" || DraftProviderInputSchema.parse(request.input).chapterId !== "chapter-2") {
        return raw;
      }
      const proposal = JSON.parse(raw) as DraftProposal;
      return JSON.stringify({ ...proposal, sections: proposal.sections.slice(0, 1) });
    });

    await expect(run({}, provider)).rejects.toMatchObject({
      code: "INVALID_STAGE_OUTPUT", stage: "draft", attempts: 1,
    });
    await expectNoDraft();
    expect(draftCalls(provider)).toHaveLength(2);
    expect(draftCalls(provider).every(({ repair }) => repair === undefined)).toBe(true);

    const retry = localProvider();
    const resumed = await run({ resume: true }, retry);
    expect(resumed.reused).toEqual(["request", "profile", "curriculum"]);
    expect(resumed.executed).toEqual(["drafts"]);
    expect(retry.generate.mock.calls.map(([request]) => request.stage)).toEqual(["draft", "draft"]);
  });
});
