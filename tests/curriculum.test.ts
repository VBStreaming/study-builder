import { lstat, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createMockProvider, CurriculumSchema, digestJson, fixtureSelector, fixtureVaultPath, prepareStudyInput,
  runCurriculumPipeline, SCHEMA_VERSION, unknownMastery,
} from "@study-builder/core";
import type { LearnerProfile, OutlineProposal, Provider } from "@study-builder/core";

const colorsPack = fileURLToPath(new URL("../fixtures/packs/colors.v1.json", import.meta.url));
const msaPack = fileURLToPath(new URL("../content/packs/msa.v1.json", import.meta.url));
const privateNote = "10-Projects/fake-private-note-S05.md";
const emptyProfile: LearnerProfile = { schemaVersion: SCHEMA_VERSION, knowledge: [] };
let dir: string;
let out: string;

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), "study-curriculum-"));
  out = join(dir, "out");
});
afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

function payload(outDir: string, name: string) {
  return readFile(join(outDir, ".study", "stages", `${name}.json`), "utf8");
}

const outline = {
  title: "MSA 예시",
  chapters: [
    { title: "서비스 API", sections: [
      { title: "API", conceptId: "rest", objectiveId: "design-resource-uri", activity: "예에서 URI를 찾아봅니다." },
      { title: "소유권", conceptId: "data-boundary", objectiveId: "identify-data-owner", activity: "소유 서비스를 정해 봅니다." },
    ] },
    {
      title: "저장소",
      prerequisiteChapters: [1],
      sections: [
        { title: "DB", conceptId: "shared-database", objectiveId: "distinguish-database-sharing", activity: "구성을 비교해 봅니다." },
      ],
    },
  ],
} satisfies OutlineProposal;

function fakeOutline(proposal: OutlineProposal): { generate: ReturnType<typeof vi.fn<Provider["generate"]>> } {
  return { generate: vi.fn<Provider["generate"]>().mockResolvedValue(JSON.stringify(proposal)) };
}

describe("intake and curriculum checkpoints", () => {
  it("builds a bounded, stable MSA curriculum with earlier prerequisites and zero invented mastery", async () => {
    const provider = { generate: vi.fn(createMockProvider().generate) };
    const first = await runCurriculumPipeline({ topic: "   ＭＳＡ   ", out }, provider);
    expect(first.executed).toEqual(["request", "profile", "curriculum"]);
    expect(first.request).toMatchObject({ topic: "msa", language: "ko", pack: { id: "msa", version: 1 } });
    expect(first.request.pack.digest).toBe(digestJson((await prepareStudyInput({ topic: "MSA" })).pack));
    expect(first.profile.knowledge.map(({ conceptId }) => conceptId)).toEqual([
      "rest", "data-boundary", "shared-database", "db-access-control",
    ]);

    const { chapters } = CurriculumSchema.parse(first.curriculum);
    expect(chapters.map(({ id, prerequisiteIds }) => [id, prerequisiteIds])).toEqual([
      ["chapter-1", []], ["chapter-2", ["chapter-1"]],
    ]);
    expect(first.curriculum.modules[0].chapterIds).toEqual(["chapter-1", "chapter-2"]);
    for (const chapter of chapters) {
      expect(chapter.mastery).toEqual(unknownMastery());
      expect(chapter.sections).toHaveLength(2);
      expect(chapter.objectiveIds).toHaveLength(2);
      for (const section of chapter.sections) expect(section.mastery).toEqual(unknownMastery());
    }
    for (const entry of first.profile.knowledge) expect(entry.mastery).toEqual(unknownMastery());

    const same = await runCurriculumPipeline({ topic: "msa", out, resume: true }, provider);
    expect(same.reused).toEqual(first.executed);
    expect(same.executed).toEqual([]);
    expect(provider.generate).toHaveBeenCalledTimes(1);

    const secondOut = join(dir, "second");
    const second = await runCurriculumPipeline({ topic: "msa", out: secondOut });
    expect(second.curriculum).toEqual(first.curriculum);
    for (const name of ["00-request", "01-profile", "02-curriculum"]) {
      expect(await payload(secondOut, name)).toBe(await payload(out, name));
    }
  });

  it("supports a different explicit local pack and pins only its canonical identity", async () => {
    const result = await runCurriculumPipeline({
      topic: "colors", sources: colorsPack, out, caps: { chapters: 1, sectionsPerChapter: 1 },
    });
    expect(result.request.pack.id).toBe("colors");
    expect(result.curriculum.chapters).toHaveLength(1);
    expect(result.curriculum.chapters[0].sections.map(({ conceptId }) => conceptId)).toEqual(["hex-color"]);
    expect(await payload(out, "00-request")).not.toContain(colorsPack);
  });

  it.each([
    { topic: " ", code: "INVALID_REQUEST" },
    { topic: "msa", provider: { kind: "http", model: " " } as const, code: "INVALID_REQUEST" },
    { topic: "msa", caps: { chapters: 3, sectionsPerChapter: 2 }, code: "INVALID_REQUEST" },
    { topic: "other-topic", code: "SOURCE_PACK_REQUIRED" },
    { topic: "msa", sources: colorsPack, code: "SOURCE_PACK_REQUIRED" },
    { topic: "colors", sources: "no-such-pack.json", code: "SOURCE_PACK_REQUIRED" },
  ])("rejects $code before reserving OUT", async ({ code, ...options }) => {
    const provider = fakeOutline(outline);
    await expect(runCurriculumPipeline({ ...options, out }, provider)).rejects.toMatchObject({ code });
    await expect(lstat(out)).rejects.toMatchObject({ code: "ENOENT" });
    expect(provider.generate).not.toHaveBeenCalled();
  });

  it("fails closed for malformed or symlinked local catalogs without leaking paths", async () => {
    const file = join(dir, "bad-source.json");
    await writeFile(file, '{"broken":"fake-example"');
    const alias = join(dir, "pack-alias.json");
    await symlink(msaPack, alias);
    for (const sources of [file, alias]) {
      await expect(runCurriculumPipeline({ topic: "msa", out, sources })).rejects.toMatchObject({
        code: "INVALID_SOURCE_PACK", message: "INVALID_SOURCE_PACK: check its wire shape and catalog references.",
      });
    }
    await expect(lstat(out)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("refuses OUT/vault overlap and symlink aliases before creating OUT or calling the provider", async () => {
    const vault = join(dir, "synthetic-vault");
    const alias = join(dir, "vault-alias");
    await mkdir(vault);
    await symlink(vault, alias);
    const provider = fakeOutline(outline);
    for (const [parent, code] of [[vault, "VAULT_OUTPUT_OVERLAP"], [alias, "UNSAFE_OUTPUT_PATH"]]) {
      const overlapping = join(parent, "new-output");
      await expect(runCurriculumPipeline({ topic: "msa", vault, out: overlapping, profile: emptyProfile }, provider))
        .rejects.toMatchObject({ code });
      await expect(lstat(overlapping)).rejects.toMatchObject({ code: "ENOENT" });
    }
    expect(provider.generate).not.toHaveBeenCalled();
  });

  it.each([
    ["cycle", (proposal: OutlineProposal) => { proposal.chapters[0].prerequisiteChapters = [2]; }],
    ["self reference", (proposal: OutlineProposal) => { proposal.chapters[1].prerequisiteChapters = [2]; }],
    ["wrong objective focus", (proposal: OutlineProposal) => {
      proposal.chapters[0].sections[0].objectiveId = "identify-data-owner";
    }],
    ["unknown concept", (proposal: OutlineProposal) => { proposal.chapters[0].sections[0].conceptId = "fake"; }],
  ] as const)("rejects a wire-valid %s as a domain error without repair or curriculum commit", async (name, change) => {
    const proposal: OutlineProposal = structuredClone(outline);
    change(proposal);
    const provider = fakeOutline(proposal);
    await expect(runCurriculumPipeline({ topic: "msa", out }, provider)).rejects.toMatchObject({
      code: name === "unknown concept" ? "UNKNOWN_CONCEPT_ID" : "INVALID_STAGE_OUTPUT", stage: "outline", attempts: 1,
    });
    expect(provider.generate).toHaveBeenCalledTimes(1);
    await expect(payload(out, "02-curriculum")).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("keeps known/weak local evidence and prerequisites while sharing only a bounded projection", async () => {
    const vault = join(dir, "synthetic-vault");
    await mkdir(vault);
    const evidence = { notePath: privateNote, concept: "shared-database", reason: "weak-link" };
    const profile: LearnerProfile = {
      schemaVersion: 1,
      context: { projectKind: "loan-service", stack: ["spring"], infra: ["homelab"], supportingNotes: [privateNote] },
      knowledge: [
        { conceptId: "rest", mastery: { level: "known", confidence: 0.85, evidence: [
          { notePath: privateNote, concept: "rest", reason: "applied-and-explained" },
        ] } },
        { conceptId: "shared-database", mastery: { level: "unknown", confidence: 0.2, evidence: [evidence] } },
      ],
    };
    const proposal: OutlineProposal = structuredClone(outline);
    proposal.chapters[1].sections.push({
      title: "접근 권한", conceptId: "db-access-control", objectiveId: "assign-database-privileges", activity: "계정을 비교합니다.",
    });
    const provider = fakeOutline(proposal);
    const result = await runCurriculumPipeline({ topic: "msa", out, vault, profile }, provider);
    expect(result.curriculum.chapters[0].sections[0].mastery).toEqual(profile.knowledge[0].mastery);
    expect(result.curriculum.chapters[0].mastery).toEqual(unknownMastery());
    expect(result.curriculum.chapters[1].mastery).toEqual({ level: "unknown", confidence: 0, evidence: [evidence] });
    expect(result.curriculum.chapters[1].prerequisiteIds).toEqual(["chapter-1"]);
    const sent = provider.generate.mock.calls[0][0].input;
    expect(sent).toMatchObject({
      context: { projectKind: "loan-service", stack: ["spring"], infra: ["homelab"] },
      knowledge: [{ conceptId: "rest", level: "known" }, { conceptId: "shared-database", level: "unknown" }],
    });
    expect(JSON.stringify(sent)).not.toMatch(/fake-private-note|supportingNotes|evidence|applied-and-explained|confidence|alias/);
    expect(await payload(out, "01-profile")).toContain(privateNote);
    expect(await payload(out, "00-request")).not.toContain(vault);
  });

  it("loads the bundled profile using the symbolic selector outside the checkout", async () => {
    const cwd = vi.spyOn(process, "cwd").mockReturnValue(dir);
    try {
      const result = await runCurriculumPipeline({ topic: "msa", out, vault: fixtureSelector });
      expect(result.curriculum.chapters[0].sections[0].mastery).toMatchObject({ level: "known", confidence: 0.85 });
      expect(result.profile.context?.projectKind).toBe("loan-service");
      await expect(runCurriculumPipeline({ topic: "msa", out: join(fixtureVaultPath, "would-write") }))
        .rejects.toMatchObject({ code: "VAULT_OUTPUT_OVERLAP" });
    } finally {
      cwd.mockRestore();
    }
  });

  it("rejects a non-fixture selector without reading its target or claiming OUT", async () => {
    const provider = fakeOutline(outline);
    await expect(runCurriculumPipeline({ topic: "msa", vault: join(dir, "nonexistent-vault"), out }, provider))
      .rejects.toMatchObject({ code: "VAULT_NOT_ALLOWED" });
    await expect(lstat(out)).rejects.toMatchObject({ code: "ENOENT" });
    expect(provider.generate).not.toHaveBeenCalled();
  });

  it("changes only the invalid suffix when a local learner profile changes", async () => {
    const vault = join(dir, "synthetic-vault");
    await mkdir(vault);
    const options = { topic: "msa", out, vault };
    const provider = { generate: vi.fn(createMockProvider().generate) };
    const before = await runCurriculumPipeline({ ...options, profile: emptyProfile }, provider);
    const profile: LearnerProfile = {
      schemaVersion: 1,
      knowledge: [{ conceptId: "rest", mastery: {
        level: "partial", confidence: 0.55, evidence: [{ notePath: privateNote, concept: "rest", reason: "explanation" }],
      } }],
    };
    const updated = await runCurriculumPipeline({ ...options, profile, resume: true }, provider);
    expect(updated.reused).toEqual(["request"]);
    expect(updated.executed).toEqual(["profile", "curriculum"]);
    expect(updated.curriculum.chapters[0].sections[0].activity).not.toEqual(before.curriculum.chapters[0].sections[0].activity);
    expect(provider.generate).toHaveBeenCalledTimes(2);
  });
});
