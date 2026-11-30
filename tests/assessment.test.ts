import { lstat, mkdtemp, readFile, readdir, rm, rmdir, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AssessmentProposalSchema, AssessmentProviderInputSchema, AssessmentsSchema, createAssessmentStage,
  createDraftStage, createFoundationStages, createMockProvider, createVerificationStage, defaultPracticeAdapter,
  prepareStudyInput, PracticeSpecSchema, runCheckpointStages, runPractice,
} from "@study-builder/core";
import type { AssessmentProposal, LearnerProfile, PracticeAdapter, PracticeSpec, Provider } from "@study-builder/core";

const mock = createMockProvider();
const hidden = "S08-hidden-test-canary";
const privateNote = "30-Knowledge/S08-private-note-canary.md";
const privateReason = "S08-private-reason-canary";
const profiles: LearnerProfile = {
  schemaVersion: 1,
  knowledge: [{ conceptId: "rest", mastery: {
    level: "partial", confidence: 0.55, evidence: [{ concept: "rest", notePath: privateNote, reason: privateReason }],
  } }],
};
const fetchTrap = vi.fn(() => { throw new Error("unexpected network"); });
let root: string;
let out: string;
let privateDir: string;

type EditQuiz = (proposal: AssessmentProposal) => void;

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "study-assessment-"));
  out = join(root, "out");
  privateDir = join(out, ".study", "assessment");
  vi.stubGlobal("fetch", fetchTrap);
});
afterEach(async () => {
  expect(fetchTrap).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
  fetchTrap.mockClear();
  await rm(root, { recursive: true, force: true });
});

async function setup(options: { edit?: EditQuiz; adapter?: PracticeAdapter } = {}) {
  const input = await prepareStudyInput({ topic: "MSA" });
  const provider = { generate: vi.fn<Provider["generate"]>(async (request, signal) => {
    const original = await mock.generate(request, signal);
    if (request.stage !== "assess" || !options.edit) return original;
    const proposed = AssessmentProposalSchema.parse(JSON.parse(original));
    options.edit(proposed);
    return JSON.stringify(proposed);
  }) };
  const stages = [
    ...createFoundationStages(input, provider, { profile: profiles }),
    createDraftStage(input, provider), createVerificationStage(input),
    createAssessmentStage(input, provider, { practiceAdapter: options.adapter }),
  ];
  return {
    provider,
    run: async (resume = false) => runCheckpointStages({ out, topic: input.request.topic, resume }, stages),
  };
}

function testAdapter(): PracticeAdapter {
  return {
    id: "s08-test-adapter",
    version: 3,
    build: vi.fn((chapter) => {
      const spec = defaultPracticeAdapter.build(chapter) as PracticeSpec;
      return {
        ...spec, problem: "테스트용 연습",
        hiddenSet: { ...spec.hiddenSet, cases: [{ id: "alternate-case", input: hidden, expected: hidden }] },
      };
    }),
    validate: vi.fn(() => true),
  };
}

describe("assessment stage", () => {
  it("builds a quiz and a substitute practice per chapter while keeping hidden cases and mastery out of the provider", async () => {
    const adapter = testAdapter();
    const { run, provider } = await setup({ adapter });
    const result = await run();
    const { chapters } = AssessmentsSchema.parse(result.outputs.get("assessments"));
    expect(chapters.map(({ chapterId }) => chapterId)).toEqual(["chapter-1", "chapter-2"]);
    const calls = provider.generate.mock.calls.filter(([request]) => request.stage === "assess");
    expect(calls).toHaveLength(2);
    expect(JSON.stringify(calls)).not.toMatch(/S08-hidden-test-canary|S08-private-(?:note|reason)-canary|evidence|hiddenSet/);
    expect(adapter.build).toHaveBeenCalledTimes(2);
    expect(adapter.validate).toHaveBeenCalledTimes(2);
    expect((await readdir(privateDir)).sort()).toEqual(["chapter-1.json", "chapter-2.json"]);

    for (const [{ input }, entry] of calls.map((call, i) => [call[0], chapters[i]] as const)) {
      const asked = AssessmentProviderInputSchema.parse(input);
      expect(entry.quiz.chapterId).toBe(entry.chapterId);
      expect(entry.exercise.chapterId).toBe(entry.chapterId);
      expect(entry.exercise.adapter).toEqual({ id: "s08-test-adapter", version: 3 });
      expect(entry.exercise.problem).toBe("테스트용 연습");
      expect(JSON.stringify(entry)).not.toContain(hidden);
      expect(entry.quiz.items.length).toBeGreaterThan(0);
      expect(adapter.build).toHaveBeenCalledWith({
        id: entry.chapterId, conceptIds: entry.exercise.conceptIds, objectiveIds: entry.exercise.objectiveIds,
      });
      for (const item of entry.quiz.items) {
        const objective = asked.objectives.find(({ id }) => id === item.objectiveId);
        const statement = objective?.claims.find(({ id }) => id === item.claimIds[0])?.statement;
        expect(statement).toBeDefined();
        expect(item.options[item.correctIndex]).toBe(statement);
        expect(item.rationale).toBe(statement);
      }
      const path = join(privateDir, `${entry.chapterId}.json`);
      const bytes = await readFile(path);
      expect(entry.privateSetDigest).toBe(createHash("sha256").update(bytes).digest("hex"));
      expect((await lstat(path)).mode & 0o077).toBe(0);
      expect(PracticeSpecSchema.parse(JSON.parse(bytes.toString("utf8")))).toMatchObject({
        schemaVersion: "practice-spec/1", id: entry.exercise.id, chapterId: entry.chapterId,
        hiddenSet: { id: entry.exercise.hiddenSetId, cases: [{ id: "alternate-case", input: hidden, expected: hidden }] },
      });
    }
    const stage = await readFile(join(out, ".study", "stages", "05-assessments.json"), "utf8");
    expect(stage).not.toContain(hidden);
    expect(runPractice(chapters[0].exercise, { note: hidden })).toEqual({ status: "not_implemented" });
    expect((await run(true)).executed).toEqual([]);
    expect(provider.generate).toHaveBeenCalledTimes(5);
    expect(adapter.build).toHaveBeenCalledTimes(2);
  });

  it.each<{ name: string; edit: EditQuiz }>([
    { name: "an out-of-range chosen answer", edit(p) { p.items[0].correctIndex = p.items[0].options.length; } },
    { name: "duplicate answers after normalization", edit(p) { p.items[0].options[1] = "  " + p.items[0].options[0] + "  "; } },
    { name: "a wrong non-reviewed answer", edit(p) { p.items[0].correctIndex = 1 - p.items[0].correctIndex; } },
    { name: "a foreign chapter id", edit(p) { p.chapterId = p.chapterId === "chapter-1" ? "chapter-2" : "chapter-1"; } },
    { name: "a foreign objective id", edit(p) { p.items[0].objectiveId = "foreign-objective"; } },
    { name: "a foreign claim id", edit(p) { p.items[0].claimIds = ["chapter-2-section-1-block-1"]; } },
    { name: "a different objective's valid claim", edit(p) { p.items[0].claimIds = p.items[1].claimIds; } },
    { name: "duplicate claim refs", edit(p) { p.items[0].claimIds.push(p.items[0].claimIds[0]); } },
  ])("rejects $name without writing private cases or a valid assessment checkpoint", async ({ edit }) => {
    const { run, provider } = await setup({ edit });
    await expect(run()).rejects.toMatchObject({ code: "INVALID_STAGE_OUTPUT", stage: "assess", attempts: 1 });
    expect(provider.generate.mock.calls.filter(([request]) => request.stage === "assess")).toHaveLength(1);
    await expect(lstat(privateDir)).rejects.toMatchObject({ code: "ENOENT" });
    await expect(lstat(join(out, ".study", "stages", "05-assessments.meta.json"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("rejects a practice adapter's traversal starter file before persisting any cases", async () => {
    const good = testAdapter();
    const { run } = await setup({ adapter: {
      ...good,
      build(chapter) {
        const spec = good.build(chapter) as PracticeSpec;
        return { ...spec, starterFiles: [{ path: "../escape.mjs", content: "placeholder" }] };
      },
    } });
    await expect(run()).rejects.toMatchObject({ code: "INVALID_PRACTICE_SPEC" });
    await expect(lstat(privateDir)).rejects.toMatchObject({ code: "ENOENT" });
    await expect(lstat(join(root, "escape.mjs"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it.each(["missing", "tampered"] as const)("regenerates only assessment when its sidecar is %s", async (damage) => {
    const { provider, run } = await setup();
    await run();
    const path = join(privateDir, "chapter-1.json");
    const original = await readFile(path);
    if (damage === "missing") await unlink(path);
    else await writeFile(path, "{}");
    const result = await run(true);
    expect(result.reused).toEqual(["request", "profile", "curriculum", "drafts", "verification"]);
    expect(result.executed).toEqual(["assessments"]);
    expect(provider.generate).toHaveBeenCalledTimes(7);
    expect(await readFile(path)).toEqual(original);
  });

  it("refuses a symlinked sidecar without mutating the target", async () => {
    const { provider, run } = await setup();
    await run();
    const target = join(root, "outside.json");
    await writeFile(target, "unchanged");
    const path = join(privateDir, "chapter-1.json");
    await unlink(path);
    await symlink(target, path);
    await expect(run(true)).rejects.toMatchObject({ code: "UNSAFE_OUTPUT_PATH" });
    expect(provider.generate).toHaveBeenCalledTimes(5);
    expect(await readFile(target, "utf8")).toBe("unchanged");
  });

  it("refuses a symlinked sidecar directory before reading its target", async () => {
    const { provider, run } = await setup();
    await run();
    await unlink(join(privateDir, "chapter-1.json"));
    await unlink(join(privateDir, "chapter-2.json"));
    await rmdir(privateDir);
    await symlink(root, privateDir, "dir");
    await expect(run(true)).rejects.toMatchObject({ code: "UNSAFE_OUTPUT_PATH" });
    expect(provider.generate).toHaveBeenCalledTimes(5);
    await expect(lstat(join(root, "chapter-1.json"))).rejects.toMatchObject({ code: "ENOENT" });
  });
});
