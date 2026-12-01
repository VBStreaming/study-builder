import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { cp, lstat, mkdir, mkdtemp, readFile, readdir, realpath, rename, rm, symlink, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  AssessmentProposalSchema, BibliographySchema, canonicalJson, createMockProvider, defaultPracticeAdapter, DraftProposalSchema, DraftProviderInputSchema, fixtureVaultPath, OutlineProposalSchema, PublicExerciseSchema, QuizSchema, readTextbook,
  prepareStudyInput, runTextbookPipeline, TextbookManifestSchema, VerificationReportSchema,
} from "@study-builder/core";
import type { LearnerProfile, PracticeAdapter, PracticeSpec, Provider } from "@study-builder/core";
import { lessonChapterMarkdown, markdownText, renderBundle } from "../packages/core/src/pipeline/render.js";
import { readTextbookLesson } from "../packages/core/src/pipeline/publish.js";

const prefix = ["request", "profile", "curriculum", "drafts", "verification", "assessments"];
const unknown = { level: "unknown", confidence: 0, evidence: [] };
const hidden = "synthetic-publish-case-canary";
const fetchTrap = vi.fn(() => { throw new Error("unexpected network"); });
let root: string;
let out: string;

function bundlePath(...parts: string[]) {
  return join(out, "bundle", ...parts);
}

function studyPath(...parts: string[]) {
  return join(out, ".study", ...parts);
}

function receiptPath() {
  return studyPath("stages", "06-publish.json");
}

function intentPath() {
  return studyPath("publish-intent.json");
}

async function json(path: string): Promise<unknown> {
  return JSON.parse(await readFile(path, "utf8"));
}

async function snapshot(path: string) {
  const entries = await readdir(path, { recursive: true, withFileTypes: true });
  const children = entries.map((entry) => ({
    entry,
    key: relative(path, join(entry.parentPath, entry.name)).replaceAll("\\", "/"),
  }));
  children.sort((left, right) => left.key < right.key ? -1 : left.key === right.key ? 0 : 1);
  return new Map(await Promise.all(children.map(async ({ entry, key }) => {
    if (!entry.isFile() && !entry.isDirectory()) throw new Error("unexpected snapshot entry type");
    return [key, entry.isDirectory() ? null : await readFile(join(entry.parentPath, entry.name))] as const;
  })));
}

function noReplay() {
  return { generate: vi.fn<Provider["generate"]>(() => { throw new Error("unexpected generation"); }) };
}

function counted() {
  return { generate: vi.fn<Provider["generate"]>(createMockProvider().generate) };
}

function hiddenCaseAdapter(): PracticeAdapter {
  const adapter = { id: "publish-test-adapter", version: 1 };
  return {
    ...adapter,
    build(chapter) {
      const spec = defaultPracticeAdapter.build(chapter) as PracticeSpec;
      return { ...spec, hiddenSet: { ...spec.hiddenSet, cases: [{ id: "private-case", input: hidden, expected: hidden }] } };
    },
    validate: () => true,
  };
}

function run(options: Partial<Parameters<typeof runTextbookPipeline>[0]> = {}, provider?: Provider) {
  return runTextbookPipeline({ topic: "MSA", out, ...options }, provider);
}

beforeEach(async () => {
  root = await mkdtemp(join(await realpath(tmpdir()), "study-builder-publish-"));
  out = join(root, "out");
  vi.stubGlobal("fetch", fetchTrap);
});

afterEach(async () => {
  try {
    expect(fetchTrap).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
    fetchTrap.mockClear();
    await rm(root, { recursive: true, force: true });
  }
});

describe("textbook publication", () => {
  it("publishes a valid no-vault MSA book with one assessed, cited resource set per ordered chapter", async () => {
    const provider = counted();
    const result = await run({ practiceAdapter: hiddenCaseAdapter() }, provider);
    expect(result.executed).toEqual([...prefix, "publish"]);
    expect(result.reused).toEqual([]);
    expect(provider.generate.mock.calls.map(([request]) => request.stage)).toEqual(["outline", "draft", "draft", "assess", "assess"]);

    const manifest = TextbookManifestSchema.parse(await json(bundlePath("manifest.json")));
    expect(result.manifestPath).toBe(bundlePath("manifest.json"));
    expect(await readTextbook(out)).toEqual(manifest);
    expect(result.manifest).toEqual(manifest);
    expect(manifest).toMatchObject({ schemaVersion: 1, topic: "msa", language: "ko", referencedNotes: [] });
    expect(manifest.chapters.map(({ id }) => id)).toEqual(["chapter-1", "chapter-2"]);
    expect(manifest.modules.flatMap(({ chapterIds }) => chapterIds)).toEqual(["chapter-1", "chapter-2"]);

    expect(manifest.sources.path).toBe("sources.json");
    expect(manifest.verification.path).toBe("verification.json");
    const usedResources = new Set(["manifest.json"]);
    async function verifiedBytes(ref: { path: string; sha256: string }) {
      expect(usedResources.has(ref.path)).toBe(false);
      usedResources.add(ref.path);
      const bytes = await readFile(bundlePath(ref.path));
      expect(createHash("sha256").update(bytes).digest("hex"), ref.path).toBe(ref.sha256);
      return bytes.toString("utf8");
    }
    const bibliography = BibliographySchema.parse(JSON.parse(await verifiedBytes(manifest.sources)));
    const verification = VerificationReportSchema.parse(JSON.parse(await verifiedBytes(manifest.verification)));
    expect(verification.status).toBe("passed");
    const sources = new Map(bibliography.sources.map((source) => [source.id, source]));
    const { pack } = await prepareStudyInput({ topic: "MSA" });

    for (const chapter of manifest.chapters) {
      expect(chapter.mastery).toEqual(unknown);
      expect(chapter.markdown.path).toBe(`chapters/${chapter.id}.md`);
      expect(chapter.quiz.path).toBe(`quizzes/${chapter.id}.json`);
      expect(chapter.exercise.path).toBe(`exercises/${chapter.id}.json`);
      const markdown = await verifiedBytes(chapter.markdown);
      for (const id of chapter.prerequisiteIds) {
        expect(markdown).toContain(`[${id}](./${id}.md)`);
        expect(manifest.chapters.find(({ id: candidate }) => candidate === id)?.markdown.path)
          .toBe(`chapters/${id}.md`);
      }
      const quiz = QuizSchema.parse(JSON.parse(await verifiedBytes(chapter.quiz)));
      const exercise = PublicExerciseSchema.parse(JSON.parse(await verifiedBytes(chapter.exercise)));
      expect(quiz.chapterId).toBe(chapter.id);
      expect(exercise.chapterId).toBe(chapter.id);

      const markerCount = [...markdown.matchAll(/\[출처 \d+\]\(#source-([a-z0-9-]+)\)/g)].length;
      const claims = verification.claims.filter(({ chapterId }) => chapterId === chapter.id);
      expect(markerCount).toBe(claims.length);
      for (const section of chapter.sections) {
        expect(section.mastery).toEqual(unknown);
        expect(markdown.split("\n")).toContain(`<a id="${section.id}"></a>`);
        const sectionClaims = claims.filter(({ sectionId }) => sectionId === section.id);
        expect(sectionClaims.length).toBeGreaterThan(0);
        for (const claim of sectionClaims) {
          if (claim.status !== "supported") throw new Error("published claim must be supported");
          const source = sources.get(claim.sourceId);
          expect(source?.locator).toBe(claim.locator);
          if (!source) throw new Error("published claim must resolve to the bibliography");
          expect(markdown).toContain(`(<${new URL(source.url).href}>)`);
          expect(markdown).toContain(`](#source-${claim.sourceId})`);
          expect(markdown.split("\n")).toContain(`<a id="source-${claim.sourceId}"></a>`);
        }
      }
      for (const item of quiz.items) {
        const objective = pack.objectives.find(({ id }) => id === item.objectiveId)!;
        expect(item.question).toBe(`학습 목표 ‘${objective.outcome}’에 비춰 볼 때, 학습서에서 확인한 설명은 무엇인가요?`);
        expect(chapter.objectiveIds).toContain(item.objectiveId);
        expect(item.options[item.correctIndex]).toBeDefined();
        expect(item.claimIds.every((id) => claims.some((claim) => claim.id === id))).toBe(true);
      }
      expect(exercise.objectiveIds.every((id) => chapter.objectiveIds.includes(id))).toBe(true);
    }
    const published = await snapshot(bundlePath());
    expect(new Set([...published].filter(([, bytes]) => bytes !== null).map(([name]) => name))).toEqual(usedResources);
    for (const [path, bytes] of published) {
      if (bytes === null) continue;
      expect(bytes.toString("utf8"), path).not.toMatch(new RegExp(`${hidden}|hiddenSet"|privateSetDigest`));
    }
    for (const { id } of manifest.chapters) {
      expect(await readFile(studyPath("assessment", `${id}.json`), "utf8")).toContain(hidden);
    }
  });

  it("projects isolated sections with evidence and deduplicated references in chapter citation order", async () => {
    const mock = createMockProvider();
    const provider: Provider = { async generate(request, signal) {
      const text = await mock.generate(request, signal);
      if (request.stage !== "draft") return text;
      const input = DraftProviderInputSchema.parse(request.input);
      const draft = DraftProposalSchema.parse(JSON.parse(text));
      for (const [i, section] of draft.sections.entries()) {
        const facts = input.facts.filter(({ conceptId }) => conceptId === input.sections[i].conceptId).reverse();
        section.blocks.unshift(...facts.map(({ id, sourceId, statement }) => ({ kind: "claim" as const, factId: id, sourceId, statement })));
      }
      return JSON.stringify(draft);
    } };
    const { manifest } = await run({ vault: fixtureVaultPath }, provider);
    const { chapters } = await readTextbookLesson(out);
    const bibliography = BibliographySchema.parse(await json(bundlePath("sources.json")));
    for (const [i, chapter] of chapters.entries()) {
      const content = chapter.steps[0];
      const published = manifest.chapters[i];
      expect(content.markdown).toBe(await readFile(bundlePath(published.markdown.path), "utf8"));
      expect(content.sections.map(({ id }) => id)).toEqual(published.sections.map(({ id }) => id));
      for (const [j, section] of content.sections.entries()) {
        const { id, title, mastery, objectiveId } = published.sections[j];
        expect(section).toMatchObject({ id, title, mastery });
        expect(section.markdown.startsWith(`## ${title}\n\n`)).toBe(true);
        expect(section.markdown).toContain("**가상 예시·질문:**");
        expect(section.markdown).not.toMatch(/<a id=|^## 참고 자료$/mu);
        const next = published.sections[j + 1];
        const end = next ? `<a id="${next.id}"></a>` : "## 참고 자료";
        const bookSection = content.markdown.split(`<a id="${id}"></a>\n\n`)[1].split(`\n\n${end}`)[0];
        const original = bookSection.replace(/\\([.:()])/g, "$1");
        const outcome = chapter.objectives?.find((objective) => objective.id === objectiveId)?.outcome;
        const goalLine = `\n**목표:** ${outcome}\n`;
        expect(original).toContain(goalLine);
        const knownLink = "[리소스 복습](./chapter-1.md)";
        const label = "추가로 연습할 질문을 하나 적어 보세요";
        const missingLink = `[${label}](./missing.md)`;
        if (id === "chapter-2-section-1") {
          expect(original).toContain(knownLink);
          expect(original).toContain(missingLink);
        }
        expect(section.markdown).toBe(original.replace(goalLine, "\n")
          .replace(knownLink, `[${chapters[0].title}](#step/chapter-1/content)`)
          .replace(missingLink, label));
        const cites = [...section.markdown.matchAll(/\[출처 (\d+)\]\(#source-([a-z0-9-]+)\)/gu)];
        const expected = new Map(cites.map(([, n, sourceId]) => {
          const { title, url, locator } = bibliography.sources.find(({ id }) => id === sourceId)!;
          return [sourceId, { sourceId, title, url, locator, n: Number(n) }];
        }));
        expect(cites.length).toBeGreaterThan(expected.size);
        expect(section.references).toEqual([...expected.values()]);
      }
    }
    // Chapter two shares the first cited source across both sections.
    expect(chapters[1].steps[0].sections.map(({ references }) => references.map(({ n }) => n))).toEqual([[1, 2], [1]]);
  });

  it("rewrites chapter-file links in reader Markdown and records only intro links in order", async () => {
    const { manifest } = await run({ caps: { chapters: 2, sectionsPerChapter: 1 } });
    const [first, second] = manifest.chapters;
    const firstLink = { text: "서비스 [경계]\\", stepId: first.id + "/content" };
    const secondLink = { text: second.title, stepId: second.id + "/content" };
    const targets = new Map([[first.id, firstLink], [second.id, secondLink]]);
    const firstFile = `[첫 장](./${first.id}.md)`;
    const secondFile = `[다음 장](./${second.id}.md)`;
    const firstFragment = `[서비스 &#91;경계&#93;&#92;](#step/${firstLink.stepId})`;
    const secondFragment = `[${second.title}](#step/${secondLink.stepId})`;
    const missing = "[자료 찾기](./missing.md)";
    const otherLinks = "[출처 1](#source-example) [외부](https://example.com/file.md) [파일](./notes/file.md)";
    const intro = `${secondFile}, ${missing}, ${firstFile}, ${secondFile}. ${otherLinks}`;
    const section = second.sections[0];
    const sectionStart = `## ${markdownText(section.title)}\n\n**학습 모드:** 핵심 복습`;
    const activity = "**활동:** 다음 목표를 설명하세요.";
    const bodyGoal = "**목표:** 활동에서 세운 목표";
    const markdown = [
      `# ${markdownText(second.title)}`, intro, `<a id="${section.id}"></a>`,
      `${sectionStart}\n**목표:** 첫째\n**목표:** 둘째`, `${firstFile} / ${missing}`,
      activity, bodyGoal, "## 참고 자료", otherLinks,
    ].join("\n\n");

    const projection = lessonChapterMarkdown(second, markdown, [], new Map(), targets, true);
    expect(projection.intro).toBe(`${secondFragment}, 자료 찾기, ${firstFragment}, ${secondFragment}. ${otherLinks}`);
    expect(projection.links).toEqual([secondLink, firstLink, secondLink]);
    expect(projection.sections[0].markdown).toBe([
      `## ${section.title}\n\n**학습 모드:** 핵심 복습`, `${firstFragment} / 자료 찾기`, activity, bodyGoal,
    ].join("\n\n"));
    expect(projection.sections[0]).not.toHaveProperty("links");

    const unknownIntro = lessonChapterMarkdown(second, markdown.replace(intro, missing), [], new Map(), targets, false);
    expect(unknownIntro.intro).toBe("자료 찾기");
    expect(unknownIntro).not.toHaveProperty("links");
    expect(unknownIntro.sections[0].markdown).toContain("**목표:** 첫째\n**목표:** 둘째");
  });

  it("preserves only inline links to sibling chapter IDs in authored body text", () => {
    const text = "*복습:* [예 <1> & 예 *2*](./chapter-1.md), [추가](./missing.md).";
    expect(markdownText(text, true)).toBe(String.raw`\*복습\:\* [예 &lt;1&gt; &amp; 예 \*2\*](./chapter-1.md), [추가](./missing.md)\.`);
    for (const literal of [
      "[예](../chapter-1.md)", "[예](./dir/chapter-1.md)", "[예](./chapter-1.md#part)",
      "[예](./chapter-1.md?x)", "[예](https://example.com/a.md)", "[예](./bad--id.md)",
      "![예](./chapter-1.md)", "\\[예](./chapter-1.md)", "[한\n줄](./chapter-1.md)",
      "[](./chapter-1.md)", "[ ](./chapter-1.md)",
    ]) {
      expect(markdownText(literal, true)).toBe(markdownText(literal));
    }
  });

  it("renders titles and illustrations as literal text, not as new headings, HTML, or links", async () => {
    const mock = createMockProvider();
    const literal = "synthetic heading\n## extra <script> ![image](https://example.invalid) *word* x-y \\path";
    const provider: Provider = { async generate(request, signal) {
      const text = await mock.generate(request, signal);
      if (request.stage === "outline") {
        const proposed = OutlineProposalSchema.parse(JSON.parse(text));
        proposed.chapters[0].title = literal;
        proposed.chapters[0].sections[0].title = literal;
        return JSON.stringify(proposed);
      }
      if (request.stage !== "draft") return text;
      const proposed = DraftProposalSchema.parse(JSON.parse(text));
      const illustration = proposed.sections[0].blocks.find((block) => block.kind === "illustration");
      if (!illustration) throw new Error("synthetic draft unexpectedly lacks an illustration");
      illustration.prompt = literal;
      return JSON.stringify(proposed);
    } };
    await run({}, provider);
    const markdown = await readFile(bundlePath("chapters", "chapter-1.md"), "utf8");
    const expected = String.raw`synthetic heading \#\# extra &lt;script&gt; \!\[image\]\(https\:\/\/example\.invalid\) \*word\* x\-y \\path`;
    expect(markdown.split("\n")).toContain(`# ${expected}`);
    expect(markdown.split("\n")).toContain(`## ${expected}`);
    expect(markdown).toContain(`**가상 예시·질문:** ${expected}`);
    expect(markdown).not.toMatch(/^## extra|<script>|!\[image\]\(/m);
    const [chapter] = (await readTextbookLesson(out)).chapters;
    const readerText = String.raw`synthetic heading ## extra &lt;script&gt; !&#91;image&#93;(https&#58;//example.invalid) &#42;word&#42; x-y \path`;
    const lines = chapter.steps[0].sections[0].markdown.split("\n");
    expect(lines).toContain(`## ${readerText}`);
    expect(lines).toContain(`**가상 예시·질문:** ${readerText}`);
  });

  it.each([
    ["서비스 경계를 설명합니다.", false],
    ["서비스\n  경계를 설명합니다".normalize("NFD"), false],
    ["서비스 경계를 설명합니다. 대출 서비스의 예를 들어 보세요.", true],
  ] as const)("renders a separate activity only when the illustration differs: %s", async (prompt, separateActivity) => {
    const activity = "서비스 경계를 설명합니다.";
    const mock = createMockProvider();
    const provider: Provider = { async generate(request, signal) {
      const text = await mock.generate(request, signal);
      if (request.stage === "outline") {
        const proposal = OutlineProposalSchema.parse(JSON.parse(text));
        proposal.chapters[0].sections[0].activity = activity;
        return JSON.stringify(proposal);
      }
      if (request.stage !== "draft") return text;
      const proposal = DraftProposalSchema.parse(JSON.parse(text));
      const section = proposal.sections[0];
      section.blocks = [...section.blocks.filter((block) => block.kind === "claim"), { kind: "illustration", prompt }];
      if (!separateActivity) section.blocks.push({ kind: "illustration", prompt: activity });
      return JSON.stringify(proposal);
    } };
    await run({ caps: { chapters: 1, sectionsPerChapter: 1 } }, provider);
    const markdown = await readFile(bundlePath("chapters", "chapter-1.md"), "utf8");
    expect(markdown.match(/\*\*가상 예시·질문:\*\* 서비스 경계를 설명합니다/g)).toHaveLength(1);
    expect(markdown.includes("**활동:** 서비스 경계를 설명합니다\\.")).toBe(separateActivity);
    if (separateActivity) expect(markdown).toContain("대출 서비스의 예를 들어 보세요");
  });

  it("does not publish a manifest or an intent when factual verification fails", async () => {
    const mock = createMockProvider();
    const provider = { generate: vi.fn<Provider["generate"]>(async (request, signal) => {
      const text = await mock.generate(request, signal);
      if (request.stage !== "draft") return text;
      const proposed = DraftProposalSchema.parse(JSON.parse(text));
      const claim = proposed.sections[0].blocks[0];
      if (claim.kind !== "claim") throw new Error("synthetic draft unexpectedly lacks a claim");
      claim.statement = "고의로 검증되지 않은 주장.";
      return JSON.stringify(proposed);
    }) };
    await expect(run({}, provider)).rejects.toMatchObject({ code: "VERIFICATION_FAILED" });
    await expect(readTextbook(out)).rejects.toMatchObject({ code: "NOT_PUBLISHED" });
    await expect(lstat(intentPath())).rejects.toMatchObject({ code: "ENOENT" });
    await expect(lstat(receiptPath())).rejects.toMatchObject({ code: "ENOENT" });
    expect(await json(studyPath("reports", "verification.failed.json"))).toMatchObject({ status: "failed" });
    expect(provider.generate.mock.calls.map(([request]) => request.stage)).not.toContain("assess");
  });

  it("resumes a version 1 publication with its original bytes and requires matching proof", async () => {
    const caps = { chapters: 1, sectionsPerChapter: 1 };
    const mock = createMockProvider();
    const fresh = await run({ caps }, { async generate(request, signal) {
      const raw = await mock.generate(request, signal);
      if (request.stage !== "assess") return raw;
      const proposal = AssessmentProposalSchema.parse(JSON.parse(raw));
      // This historical receipt includes the original mock quiz wording.
      proposal.items[0].question = "다음 목표를 검토할 때, 학습서에서 확인한 설명은 무엇인가요? 목표: REST API 요청에서 리소스를 가리키는 URI와 조회에 쓰는 HTTP 메서드를 구분한다.";
      return JSON.stringify(proposal);
    } });
    expect(fresh.receipt.algorithmVersion).toBe(2);

    const input = await prepareStudyInput({ topic: "MSA", caps });
    const legacy = renderBundle(input, fresh.outputs, 1);
    const manifestDigest = createHash("sha256").update(legacy.files.get("manifest.json")!).digest("hex");
    // Captured from a one-section MSA book before the renderer changed.
    expect(manifestDigest).toBe("da2045715b63d9a01a167e8ea77e5277b5100dde598610d3efb6083cd567f81f");
    for (const [path, bytes] of legacy.files) await writeFile(bundlePath(path), bytes);
    const intent = { schemaVersion: 1, algorithmVersion: 1, upstreamDigest: fresh.receipt.upstreamDigest, manifestDigest };
    const receipt = { ...intent, status: "published" };
    await writeFile(intentPath(), canonicalJson(intent) + "\n");
    await writeFile(receiptPath(), canonicalJson(receipt) + "\n");
    const before = await snapshot(bundlePath());
    const provider = noReplay();
    const resumed = await run({ caps, resume: true }, provider);
    expect(resumed.manifest).toEqual(legacy.manifest);
    expect(resumed.receipt).toEqual(receipt);
    expect(resumed.executed).toEqual([]);
    expect(await snapshot(bundlePath())).toEqual(before);
    expect(provider.generate).not.toHaveBeenCalled();

    await writeFile(intentPath(), canonicalJson({ ...intent, algorithmVersion: 2 }) + "\n");
    await writeFile(receiptPath(), canonicalJson({ ...receipt, algorithmVersion: 2 }) + "\n");
    await expect(run({ caps, resume: true }, provider)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
  });

  it("resumes an older version 2 book with literal chapter-file links and its original proof", async () => {
    const fresh = await run();
    const input = await prepareStudyInput({ topic: "MSA" });
    const legacy = renderBundle(input, fresh.outputs, 2, { literalChapterLinks: true });
    const legacyMarkdown = legacy.files.get("chapters/chapter-2.md")!.toString();
    expect(legacyMarkdown).toContain(markdownText("[리소스 복습](./chapter-1.md)"));
    const manifestDigest = createHash("sha256").update(legacy.files.get("manifest.json")!).digest("hex");
    expect(manifestDigest).not.toBe(fresh.receipt.manifestDigest);
    for (const [path, bytes] of legacy.files) await writeFile(bundlePath(path), bytes);
    const receipt = { ...fresh.receipt, manifestDigest };
    const { status: _status, ...intent } = receipt;
    await writeFile(intentPath(), canonicalJson(intent) + "\n");
    await writeFile(receiptPath(), canonicalJson(receipt) + "\n");
    const before = await snapshot(bundlePath());
    const provider = noReplay();
    expect((await run({ resume: true }, provider)).receipt).toEqual(receipt);
    expect(await snapshot(bundlePath())).toEqual(before);
    expect(provider.generate).not.toHaveBeenCalled();

    await writeFile(receiptPath(), canonicalJson(fresh.receipt) + "\n");
    await expect(run({ resume: true }, provider)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
  });

  it("gives byte-identical fresh bundles and performs no generation on identical resume", async () => {
    const second = join(root, "second");
    await run();
    await run({ out: second });
    const bytes = await snapshot(bundlePath());
    expect(await snapshot(join(second, "bundle"))).toEqual(bytes);
    const provider = noReplay();
    const result = await run({ resume: true }, provider);
    expect(result.reused).toEqual([...prefix, "publish"]);
    expect(result.executed).toEqual([]);
    expect(provider.generate).not.toHaveBeenCalled();
    expect(await snapshot(bundlePath())).toEqual(bytes);
  });

  it("keeps evidence and exactly the used note references in the local manifest only", async () => {
    const vault = join(root, "synthetic-vault");
    await mkdir(vault);
    const used = "30-Knowledge/s09-used-note.md";
    const unused = "30-Knowledge/s09-unused-note.md";
    const context = "10-Projects/s09-application-context.md";
    const evidence = { notePath: used, concept: "rest", reason: "synthetic-explanatory" };
    for (const path of [used, unused, context]) {
      const [folder] = path.split("/");
      await mkdir(join(vault, folder), { recursive: true });
      await writeFile(join(vault, path), "# Synthetic lesson fixture\n");
    }
    const vaultBytes = await snapshot(vault);
    const known = { level: "known", confidence: 0.85, evidence: [evidence] } as const;
    const profile: LearnerProfile = {
      schemaVersion: 1,
      knowledge: [
        { conceptId: "rest", mastery: { ...known, evidence: [evidence] } },
        { conceptId: "db-access-control", mastery: {
          level: "partial", confidence: 0.55,
          evidence: [{ notePath: unused, concept: "db-access-control", reason: "synthetic-unused" }],
        } },
      ],
      context: {
        projectKind: "loan-service", stack: ["spring"], infra: ["homelab"], supportingNotes: [context],
      },
    };
    // A one-chapter book excludes the fourth catalog concept's evidence.
    const result = await run({ profile, vault, caps: { chapters: 1, sectionsPerChapter: 2 } });
    const manifest = await readTextbook(out);
    expect(result.manifest).toEqual(manifest);
    expect(manifest.chapters[0].sections[0]).toMatchObject({ conceptId: "rest", mastery: known });
    expect(manifest.chapters[0].sections[1]).toMatchObject({ mastery: unknown });
    expect(manifest.chapters[0].mastery).toEqual(unknown);
    expect(manifest.referencedNotes.map(({ notePath }) => notePath).sort()).toEqual([context, used].sort());
    expect(manifest.referencedNotes.find(({ notePath }) => notePath === used)?.concepts).toContain("rest");
    expect(JSON.stringify(manifest)).not.toContain(unused);
    for (const [path, bytes] of await snapshot(bundlePath())) {
      if (bytes === null || path === "manifest.json") continue;
      for (const note of [used, unused, context]) expect(bytes.toString("utf8"), path).not.toContain(note);
    }
    expect(await snapshot(vault)).toEqual(vaultBytes);
  });

  it.each(["chapters/chapter-1.md", "quizzes/chapter-2.json"] as const)(
    "does not serve or regenerate a published bundle with changed %s bytes",
    async (file) => {
      await run();
      await writeFile(bundlePath(file), "synthetic damage\n");
      const bytes = await snapshot(bundlePath());
      const stages = await snapshot(studyPath("stages"));
      const provider = noReplay();
      await expect(readTextbook(out)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
      await expect(run({ resume: true }, provider)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
      expect(provider.generate).not.toHaveBeenCalled();
      expect(await snapshot(bundlePath())).toEqual(bytes);
      expect(await snapshot(studyPath("stages"))).toEqual(stages);
    },
  );

  it("will not follow a symlinked bundle resource directory even to a byte-identical copy", async () => {
    await run();
    const saved = join(root, "synthetic-copy");
    await rename(bundlePath("chapters"), saved);
    await symlink(saved, bundlePath("chapters"), "dir");
    const bytes = await snapshot(saved);
    const provider = noReplay();
    await expect(readTextbook(out)).rejects.toMatchObject({ code: "UNSAFE_OUTPUT_PATH" });
    await expect(run({ resume: true }, provider)).rejects.toMatchObject({ code: "UNSAFE_OUTPUT_PATH" });
    expect(provider.generate).not.toHaveBeenCalled();
    expect((await lstat(bundlePath("chapters"))).isSymbolicLink()).toBe(true);
    expect(await snapshot(saved)).toEqual(bytes);
  });

  it("refuses input drift even when its mock seed would produce an identical book", async () => {
    const second = join(root, "second");
    await run();
    const changed = { kind: "mock", seed: 2 } as const;
    await run({ out: second, provider: changed });
    const bytes = await snapshot(bundlePath());
    expect(await snapshot(join(second, "bundle"))).toEqual(bytes);
    const stages = await snapshot(studyPath("stages"));
    const provider = noReplay();
    await expect(run({ resume: true, provider: changed }, provider)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
    expect(provider.generate).not.toHaveBeenCalled();
    expect(await snapshot(bundlePath())).toEqual(bytes);
    expect(await snapshot(studyPath("stages"))).toEqual(stages);
  });

  it("does not serve or consume unreferenced files in an otherwise intact bundle", async () => {
    await run();
    await writeFile(bundlePath("exercises", "unreferenced.json"), "{}");
    const bytes = await snapshot(bundlePath());
    const provider = noReplay();
    await expect(readTextbook(out)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
    await expect(run({ resume: true }, provider)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
    expect(provider.generate).not.toHaveBeenCalled();
    expect(await snapshot(bundlePath())).toEqual(bytes);
  });

  it("does not republish an OUT whose receipt survives the missing bundle, even with changed inputs", async () => {
    await run();
    await rename(bundlePath(), join(root, "missing-book"));
    const stages = await snapshot(studyPath("stages"));
    const provider = noReplay();
    await expect(readTextbook(out)).rejects.toMatchObject({ code: "NOT_PUBLISHED" });
    await expect(run({ resume: true, provider: { kind: "mock", seed: 2 } }, provider))
      .rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
    expect(provider.generate).not.toHaveBeenCalled();
    await expect(lstat(bundlePath())).rejects.toMatchObject({ code: "ENOENT" });
    expect(await snapshot(studyPath("stages"))).toEqual(stages);
  });

  it("does not regenerate a missing private case set once a bundle has been published", async () => {
    await run();
    const privateSet = studyPath("assessment", "chapter-1.json");
    await unlink(privateSet);
    const bytes = await snapshot(bundlePath());
    const stages = await snapshot(studyPath("stages"));
    const provider = noReplay();
    await expect(run({ resume: true }, provider)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
    expect(provider.generate).not.toHaveBeenCalled();
    await expect(lstat(privateSet)).rejects.toMatchObject({ code: "ENOENT" });
    expect(await snapshot(bundlePath())).toEqual(bytes);
    expect(await snapshot(studyPath("stages"))).toEqual(stages);
  });
});

type Phase = "before-rename" | "after-rename";

async function killAt(phase: Phase, prove: () => Promise<void> = async () => {}) {
  const helper = fileURLToPath(new URL("./helpers/publish-crash.mjs", import.meta.url));
  const child = spawn(process.execPath, [helper, out, phase], {
    cwd: root, env: {}, stdio: ["ignore", "ignore", "inherit", "ipc"],
  });
  // Register both listeners before awaiting either. A child exit before the
  // marker should fail immediately instead of hanging until Vitest times out.
  const exit = once(child, "exit");
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    const marker = await Promise.race([
      once(child, "message"),
      exit.then(([code, signal]) => { throw new Error(`Publish helper exited before ${phase}: ${code ?? signal}`); }),
      new Promise<never>((_, reject) => {
        timeout = setTimeout(() => reject(new Error(`Publish helper did not reach ${phase}`)), 5_000);
      }),
    ]);
    expect(marker[0]).toBe(phase);
    await prove();
  } finally {
    clearTimeout(timeout);
    if (child.pid !== undefined) {
      if (child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
      await exit;
    }
  }
  expect(await exit).toEqual([null, "SIGKILL"]);
}

describe.skipIf(process.platform !== "linux")("publication crash recovery under the output lease", () => {
  it.each(["before-rename", "after-rename"] as const)(
    "recovers with zero provider calls when the writer is killed %s",
    { timeout: 10_000 },
    async (phase) => {
      let interrupted: Awaited<ReturnType<typeof snapshot>> | undefined;
      await killAt(phase, async () => {
        await expect(lstat(receiptPath())).rejects.toMatchObject({ code: "ENOENT" });
        expect(await json(intentPath())).toMatchObject({ schemaVersion: 1 });
        if (phase === "before-rename") {
          await expect(lstat(bundlePath())).rejects.toMatchObject({ code: "ENOENT" });
          await expect(readTextbook(out)).rejects.toMatchObject({ code: "NOT_PUBLISHED" });
        } else {
          interrupted = await snapshot(bundlePath());
          expect(interrupted.size).toBeGreaterThan(1);
        }
      });
      const provider = noReplay();
      const recovered = await run({ resume: true }, provider);
      expect(recovered.reused).toEqual(expect.arrayContaining(prefix));
      expect(provider.generate).not.toHaveBeenCalled();
      expect(await readTextbook(out)).toEqual(recovered.manifest);
      expect(await json(receiptPath())).toEqual(recovered.receipt);
      const clean = join(root, "clean");
      await run({ out: clean });
      expect(await snapshot(bundlePath())).toEqual(await snapshot(join(clean, "bundle")));
      if (interrupted !== undefined) expect(await snapshot(bundlePath())).toEqual(interrupted);
    },
  );

  it.each(["missing", "wrong-upstream"] as const)("refuses a post-rename orphan with %s intent proof", { timeout: 10_000 }, async (damage) => {
    await killAt("after-rename");
    const bytes = await snapshot(bundlePath());
    if (damage === "missing") await unlink(intentPath());
    else {
      const intent = await json(intentPath()) as { upstreamDigest: string };
      await writeFile(intentPath(), canonicalJson({ ...intent, upstreamDigest: "0".repeat(64) }) + "\n");
    }
    const provider = noReplay();
    await expect(run({ resume: true }, provider)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
    expect(provider.generate).not.toHaveBeenCalled();
    await expect(lstat(receiptPath())).rejects.toMatchObject({ code: "ENOENT" });
    expect(await snapshot(bundlePath())).toEqual(bytes);
  });

  it("refuses a different, self-consistent book swapped in after rename", { timeout: 10_000 }, async () => {
    await killAt("after-rename");
    const authentic = await snapshot(bundlePath());
    const other = join(root, "different-book");
    await run({ out: other, provider: { kind: "mock", seed: 1 } });
    expect(await readTextbook(other)).toEqual(await json(join(other, "bundle", "manifest.json")));
    const foreignBytes = await snapshot(join(other, "bundle"));
    expect(foreignBytes).not.toEqual(authentic);
    await rename(bundlePath(), join(root, "authentic-book"));
    await cp(join(other, "bundle"), bundlePath(), { recursive: true });

    const provider = noReplay();
    await expect(run({ resume: true }, provider)).rejects.toMatchObject({ code: "PUBLISHED_OUTPUT" });
    expect(provider.generate).not.toHaveBeenCalled();
    await expect(lstat(receiptPath())).rejects.toMatchObject({ code: "ENOENT" });
    expect(await snapshot(bundlePath())).toEqual(foreignBytes);
  });
});
