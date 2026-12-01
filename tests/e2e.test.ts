import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readdir, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  BibliographySchema, DraftsSchema, fixtureSelector, inspectPublishedTextbook, prepareStudyInput, textbookResources,
  VerificationReportSchema,
} from "@study-builder/core";
import type { Provider, SourcePack, TextbookManifest } from "@study-builder/core";
import { generateCommand } from "../packages/cli/src/book-commands.js";

const repo = fileURLToPath(new URL("../", import.meta.url));
const bin = join(repo, "packages/cli/bin/study-builder.js");
const colorsPack = "fixtures/packs/colors.v1.json";
const withVault = ["--vault", fixtureSelector];
const modes = { known: "핵심 복습", partial: "아는 내용에서 이어가기", unknown: "기초부터 학습" };
const sha256 = (bytes: Buffer) => createHash("sha256").update(bytes).digest("hex");
let root: string;
let student: string;
let beginner: string;
let vaultBefore: Record<string, string | null>;

// Relative names and file bytes only. Keep empty directories visible in the vault snapshot.
async function tree(dir: string) {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return new Map(await Promise.all(entries.map(async (entry) => {
    const path = join(entry.parentPath, entry.name);
    if (!entry.isDirectory() && !entry.isFile()) throw new Error("Unexpected entry in demo tree");
    return [relative(dir, path), entry.isDirectory() ? null : await readFile(path)] as const;
  })));
}

async function vaultHashes() {
  const files = await tree(join(repo, fixtureSelector));
  return Object.fromEntries([...files].map(([name, bytes]) => [name, bytes === null ? null : sha256(bytes)]));
}

function expectNoVaultData(text: string) {
  // Markdown escapes punctuation in note names and prose.
  const plain = text.replace(/\\+([-./])/gu, "$1");
  expect(plain).not.toMatch(/fixtures\/vault-backend-student|fixture-[a-z-]+|fenced-decoy|fake implementation link/u);
  expect(plain).not.toMatch(/Loan Lab|HTTP Review|Service Notes|HTTP 초안|대출 실습|Give the loan service responsibility/u);
  for (const path of Object.keys(vaultBefore)) {
    if (path.endsWith(".md") && path !== "README.md") expect(plain).not.toContain(path);
  }
}

function cli(args: string[], status = 0) {
  const result = spawnSync(process.execPath, [bin, ...args], { cwd: repo, env: {}, encoding: "utf8", timeout: 15_000 });
  if (result.error) throw result.error;
  expectNoVaultData(result.stdout + result.stderr);
  expect(result.status, result.stderr).toBe(status);
  if (status === 0) expect(result.stderr).toBe("");
  return result;
}

function generate(out: string, topic: string, ...flags: string[]) {
  const { stdout } = cli(["generate", "--topic", topic, "--out", out, ...flags]);
  expect(stdout.trimEnd()).toBe(join(out, "bundle/manifest.json"));
}

async function json(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, "utf8"));
}

function anchoredText(markdown: string, id: string) {
  const parts = markdown.split(`<a id="${id}"></a>`);
  expect(parts, id).toHaveLength(2);
  return parts[1].split("<a id=")[0];
}

async function checkBook(out: string, pack: SourcePack, chapterCount: number) {
  const bundle = join(out, "bundle");
  const book = await inspectPublishedTextbook(out);
  const { manifest } = book;
  expect(await json(join(bundle, "manifest.json"))).toEqual(manifest);
  expect(manifest.topic).toBe(pack.id);
  const ids = manifest.chapters.map(({ id }) => id);
  expect(ids).toHaveLength(chapterCount);
  expect(manifest.modules.flatMap(({ chapterIds }) => chapterIds)).toEqual(ids);
  expect(book.quizzes.map(({ chapterId }) => chapterId)).toEqual(ids);
  expect(book.exercises.map(({ chapterId }) => chapterId)).toEqual(ids);
  for (const ref of textbookResources(manifest)) {
    const bytes = await readFile(join(bundle, ref.path));
    expect(sha256(bytes), ref.path).toBe(ref.sha256);
    expectNoVaultData(bytes.toString("utf8"));
  }

  const drafts = DraftsSchema.parse(await json(join(out, ".study/stages/03-drafts.json")));
  expect(drafts.chapters.map(({ id }) => id)).toEqual(ids);
  const report = VerificationReportSchema.parse(await json(join(bundle, manifest.verification.path)));
  expect(report).toMatchObject({ status: "passed", issues: [], pack: { id: pack.id } });
  const bibliography = BibliographySchema.parse(await json(join(bundle, manifest.sources.path)));
  const cited = new Set(report.claims.map(({ sourceId }) => sourceId));
  expect(bibliography.sources).toEqual(pack.sources.filter(({ id }) => cited.has(id)));
  const summary = cli(["inspect", out]).stdout;
  const claimIds: string[] = [];
  for (const [i, chapter] of manifest.chapters.entries()) {
    const markdown = book.chapters[i].markdown;
    expect(chapter.prerequisiteIds).toEqual(ids.slice(0, i));
    for (const id of chapter.prerequisiteIds) expect(markdown).toContain(`](./${id}.md)`);
    expect(summary).toContain(`${chapter.title} | mastery=${chapter.mastery.level} | quizItems=${book.quizzes[i].items.length} | exercises=1`);
    const drafted = drafts.chapters[i];
    expect(drafted.sections.map(({ id }) => id)).toEqual(chapter.sections.map(({ id }) => id));
    for (const [j, section] of chapter.sections.entries()) {
      const sectionText = anchoredText(markdown, section.id);
      expect(sectionText).toContain(`**학습 모드:** ${modes[section.mastery.level]}`);
      const blocks = drafted.sections[j].blocks.filter((block) => block.kind === "claim");
      expect(blocks.length).toBeGreaterThan(0);
      const citations = [...sectionText.matchAll(/^(.+) \[출처 \d+\]\(#source-([a-z0-9-]+)\)$/gmu)];
      expect(citations.map(([, statement, id]) => [statement.replace(/\\(.)/gu, "$1"), id]))
        .toEqual(blocks.map(({ statement, sourceId }) => [statement, sourceId]));
      for (const block of blocks) {
        claimIds.push(block.id);
        const fact = pack.facts.find(({ id }) => id === block.factId);
        const source = pack.sources.find(({ id }) => id === block.sourceId);
        expect(fact).toMatchObject({ conceptId: section.conceptId, sourceId: block.sourceId, statement: block.statement });
        expect(source).toBeDefined();
        expect(report.claims).toContainEqual({
          id: block.id, chapterId: chapter.id, sectionId: section.id, factId: block.factId, sourceId: block.sourceId,
          locator: source!.locator, status: "supported", reason: "MATCHED_REVIEWED_FACT",
        });
        const entry = anchoredText(markdown, `source-${block.sourceId}`).replace(/\\(.)/gu, "$1");
        expect(entry).toContain(`[${source!.title}](<${source!.url}>) — ${source!.locator}`);
      }
    }
  }
  expect(report.claims.map(({ id }) => id).sort()).toEqual(claimIds.sort());
  return book;
}

function checkLocalEvidence(local: TextbookManifest) {
  const manifest = structuredClone(local);
  expect(manifest.referencedNotes).toEqual([
    { notePath: "10-Projects/Loan Lab.md", concepts: ["rest"] },
    { notePath: "20-Areas/Service Notes.md", concepts: ["data-boundary"] },
    { notePath: "30-Knowledge/HTTP Review.md", concepts: ["rest"] },
  ]);
  // Mask only the permitted path slots, so a duplicate in prose or an evidence reason still fails.
  const used = manifest.referencedNotes.map(({ notePath }) => notePath);
  for (const ref of manifest.referencedNotes) ref.notePath = "";
  for (const chapter of manifest.chapters) {
    for (const { mastery } of [chapter, ...chapter.sections]) {
      for (const item of mastery.evidence) {
        expect(used).toContain(item.notePath);
        item.notePath = "";
      }
    }
  }
  expectNoVaultData(JSON.stringify(manifest));
}

describe("offline release demo", { timeout: 30_000 }, () => {
  beforeAll(async () => {
    root = await mkdtemp(join(await realpath(tmpdir()), "study-e2e-"));
    student = join(root, "msa");
    beginner = join(root, "msa-beginner");
    vaultBefore = await vaultHashes();
    generate(student, "MSA", ...withVault);
    generate(beginner, "MSA");
  });

  afterAll(async () => {
    try { expect(await vaultHashes()).toEqual(vaultBefore); }
    finally { await rm(root, { recursive: true, force: true }); }
  });

  it("publishes two cited MSA chapters and adapts the lessons to the supplied evidence", async () => {
    const { pack } = await prepareStudyInput({ topic: "MSA" });
    const adapted = await checkBook(student, pack, 2);
    const control = await checkBook(beginner, pack, 2);
    checkLocalEvidence(adapted.manifest);
    expect(adapted.manifest.chapters.map(({ mastery }) => mastery.level)).toEqual(["partial", "unknown"]);
    const sections = adapted.manifest.chapters.flatMap(({ sections }) => sections);
    expect(sections.map(({ conceptId, mastery }) => [conceptId, mastery.level])).toEqual([
      ["rest", "known"], ["data-boundary", "partial"], ["shared-database", "unknown"], ["db-access-control", "unknown"],
    ]);
    for (const { markdown } of adapted.chapters) expect(markdown).toContain("가상의 대출 서비스에서");
    expect(control.manifest.referencedNotes).toEqual([]);
    for (const chapter of control.manifest.chapters) {
      for (const { mastery } of [chapter, ...chapter.sections]) {
        expect(mastery).toEqual({ level: "unknown", confidence: 0, evidence: [] });
      }
    }
    expect(JSON.stringify(control)).not.toMatch(/적용 맥락|가상 프로젝트|가상의 대출 서비스에서/u);
    expectNoVaultData(JSON.stringify(control));
  });

  it("reproduces every bundle byte in a fresh OUT and resumes without a provider call", async () => {
    const published = await tree(join(student, "bundle"));
    const fresh = join(root, "msa-replay");
    generate(fresh, "MSA", ...withVault);
    expect(await tree(join(fresh, "bundle"))).toEqual(published);
    generate(student, "MSA", ...withVault, "--resume");
    expect(await tree(join(student, "bundle"))).toEqual(published);

    const provider = { generate: vi.fn<Provider["generate"]>().mockRejectedValue(new Error("Unexpected provider call")) };
    using printed = vi.spyOn(console, "log").mockImplementation(() => {});
    expect(await generateCommand(["--topic", "MSA", "--out", fresh, ...withVault, "--resume"], provider)).toBe(0);
    expect(provider.generate).not.toHaveBeenCalled();
    expect(printed.mock.calls).toEqual([[join(fresh, "bundle/manifest.json")]]);
    expect(await tree(join(fresh, "bundle"))).toEqual(published);
  });

  it("exports a readable preview without local note references, quiz keys or hidden cases", async () => {
    const preview = join(student, "export-preview");
    const { stdout } = cli(["export-preview", "--out", student, ...withVault]);
    const book = await inspectPublishedTextbook(student);
    expect(stdout.trimEnd().split("\n")).toEqual([
      "destination=30-Knowledge/Textbooks/msa/", ...book.manifest.chapters.map(({ id }) => `chapter=${id}.md`),
      "collisions=0", join(preview, "index.md"),
    ]);
    const files = await tree(preview);
    for (const [name, bytes] of files) {
      const text = name + "\n" + (bytes?.toString("utf8") ?? "");
      expectNoVaultData(text);
      expect(text).not.toMatch(/"(?:correctIndex|rationale|hiddenSet|cases|notePath|referencedNotes)"\s*:/u);
    }
    const index = files.get("index.md")!.toString("utf8");
    for (const [i, chapter] of book.manifest.chapters.entries()) {
      for (const ref of [chapter.markdown, chapter.quiz, chapter.exercise]) expect(index).toContain(`](${ref.path})`);
      expect(files.get(chapter.markdown.path)!.toString("utf8")).toBe(book.chapters[i].markdown);
      const quiz = book.quizzes[i];
      const items = quiz.items.map(({ correctIndex, rationale, ...item }) => item);
      expect(await json(join(preview, chapter.quiz.path))).toEqual({ ...quiz, items });
      expect(await json(join(preview, chapter.exercise.path))).toEqual(book.exercises[i]);
    }
  });

  it("requires a matching pack for colors and publishes its reviewed CSS lessons", async () => {
    const out = join(root, "colors");
    const failure = cli(["generate", "--topic", "colors", "--out", out], 2);
    expect(failure).toMatchObject({ stdout: "", stderr: "SOURCE_PACK_REQUIRED\n" });
    generate(out, "colors", "--sources", colorsPack);
    const { pack } = await prepareStudyInput({ topic: "colors", sources: colorsPack });
    const colors = await checkBook(out, pack, 1);
    expect(colors.manifest.chapters[0].conceptIds).toEqual(["hex-color", "alpha-channel"]);
    const msa = await inspectPublishedTextbook(beginner);
    expect(colors.manifest.topic).not.toBe(msa.manifest.topic);
    expect(msa.chapters.map(({ markdown }) => markdown)).not.toContain(colors.chapters[0].markdown);
  });
});
