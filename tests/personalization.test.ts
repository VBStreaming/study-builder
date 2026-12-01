import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  CreatedJobSchema, CurriculumSchema, DraftsSchema, fixtureSelector, GenerationJobSchema, inferLearnerProfile,
  LearnerProfileSchema, LocalApiTextbookSchema, prepareStudyInput, readTextbookContent, runTextbookPipeline,
  scanVault, unknownMastery,
} from "@study-builder/core";
import { startLocalApi } from "../packages/cli/src/local-api.js";

const fixtureContext = {
  projectKind: "loan-service", stack: ["java", "spring"], infra: ["homelab"],
  supportingNotes: ["10-Projects/Loan Lab.md"],
};
const pilotReferences = [
  { notePath: "10-Projects/Loan Lab.md", concepts: ["rest"] },
  { notePath: "20-Areas/Service Notes.md", concepts: ["data-boundary"] },
  { notePath: "30-Knowledge/HTTP Review.md", concepts: ["rest"] },
];

let root: string;
beforeEach(async () => { root = await mkdtemp(join(tmpdir(), "study-personalization-")); });
afterEach(async () => { await rm(root, { recursive: true, force: true }); });

async function note(vault: string, path: string, text: string) {
  const file = join(vault, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, text);
}

describe("S15 learner personalization", () => {
  it("scores independent application and explanation, one substantive signal, weak matches, and no match", async () => {
    const vault = join(root, "synthetic");
    await note(vault, "10-Projects/A Trial.md",
      "---\ntype: project\nstatus: active\ntags: [loan-service, java, spring, homelab, private-nickname]\n---\n"
      + "## Implementation\nUsed [[Protocol Note#Explanation]], [[REST alias]], and [[Protocol Note]].\n");
    await note(vault, "10-Projects/Paused Trial.md",
      "---\ntype: project\nstatus: paused\ntags: [batch-job, docker, postgresql]\n---\n"
      + "## Implementation\nUsed [[Boundary Note#Explanation]].\n");
    await note(vault, "10-Projects/Reference Only.md",
      "---\ntype: reference\nstatus: active\ntags: [service-api, docker]\n---\n"
      + "## Implementation\nRead [[Boundary Note#Explanation]].\n");
    await note(vault, "10-Projects/Excluded Trial.md",
      "---\ntype: project\nstatus: active\nprivate: true\ntags: [batch-job, linux]\n---\n"
      + "## Implementation\nUsed [[Boundary Note#Explanation]].\n");
    await note(vault, "30-Knowledge/Protocol Note.md",
      "---\ntags: [REST, rest]\naliases: [REST alias]\n---\n## Explanation\nSeparate the URI and method.\n");
    await note(vault, "30-Knowledge/Boundary Note.md",
      "---\ntags: [data-boundary]\n---\n## Explanation\nOne service owns the records.\n");
    await note(vault, "30-Knowledge/Second Boundary Note.md",
      "---\ntags: [data-boundary]\n---\n## Explanation\nBoundary of a service.\n");
    await note(vault, "00-Inbox/Reminder.md", "#shared-database #shared-database\n");
    const { pack } = await prepareStudyInput({ topic: "msa" });
    const index = await scanVault(vault, pack);
    const profile = LearnerProfileSchema.parse(inferLearnerProfile(index, pack));
    const score = Object.fromEntries(profile.knowledge.map(({ conceptId, mastery }) => [conceptId, mastery]));

    expect(score).toEqual({
      rest: { level: "known", confidence: 0.85, evidence: expect.arrayContaining([
        { notePath: "10-Projects/A Trial.md", concept: "rest", reason: "applied-in-active-project" },
        { notePath: "30-Knowledge/Protocol Note.md", concept: "rest", reason: "explained-in-note" },
      ]) },
      "data-boundary": { level: "partial", confidence: 0.55, evidence: [
        { notePath: "30-Knowledge/Boundary Note.md", concept: "data-boundary", reason: "explained-in-note" },
      ] },
      "shared-database": { level: "unknown", confidence: 0.2, evidence: [
        { notePath: "00-Inbox/Reminder.md", concept: "shared-database", reason: "weak-mention" },
      ] },
      "db-access-control": unknownMastery(),
    });
    expect(score.rest.evidence).toHaveLength(2);
    expect(profile.context).toEqual({ ...fixtureContext, supportingNotes: ["10-Projects/A Trial.md"] });
  });

  it("joins the fixture's local evidence into every curriculum, draft and book level and changes the lesson modes", async () => {
    const out = join(root, "student");
    const controlOut = join(root, "control");
    const personalized = await runTextbookPipeline({ topic: "msa", out, vault: fixtureSelector });
    const blankVault = join(root, "blank-vault");
    await mkdir(blankVault);
    const { pack } = await prepareStudyInput({ topic: "msa" });
    const blankProfile = inferLearnerProfile(await scanVault(blankVault, pack), pack);
    const blank = await runTextbookPipeline({
      topic: "msa", out: join(root, "blank"), vault: blankVault, profile: blankProfile,
    });
    const control = await runTextbookPipeline({ topic: "msa", out: controlOut });
    const profile = LearnerProfileSchema.parse(personalized.outputs.get("profile"));
    expect(profile.context).toEqual(fixtureContext);
    expect(blank.manifest).toEqual(control.manifest);
    expect(personalized.manifest.referencedNotes).toEqual(pilotReferences);
    expect(control.manifest.referencedNotes).toEqual([]);

    const modes = { known: "핵심 복습", partial: "아는 내용에서 이어가기", unknown: "기초부터 학습" };
    const expectedLevels = {
      rest: "known", "data-boundary": "partial", "shared-database": "unknown", "db-access-control": "unknown",
    } as const;
    for (const [result, location, hasVault] of [[personalized, out, true], [control, controlOut, false]] as const) {
      const curriculum = CurriculumSchema.parse(result.outputs.get("curriculum"));
      const drafts = DraftsSchema.parse(result.outputs.get("drafts"));
      const book = await readTextbookContent(location);
      expect(book.manifest).toEqual(result.manifest);
      expect(book.manifest.chapters.map(({ sections }) => sections.length)).toEqual([2, 2]);
      expect(book.quizzes).toHaveLength(2);
      expect(book.exercises).toHaveLength(2);
      for (const { items } of book.quizzes) {
        for (const { question } of items) {
          if (hasVault) expect(question).toContain("가상 프로젝트: 대출 서비스");
          else expect(question).not.toContain("가상 프로젝트:");
        }
      }
      for (const [i, chapter] of book.manifest.chapters.entries()) {
        expect(curriculum.chapters[i].mastery).toEqual(chapter.mastery);
        expect(drafts.chapters[i].mastery).toEqual(chapter.mastery);
        expect(chapter.mastery).toEqual(hasVault && i === 0
          ? chapter.sections.find(({ conceptId }) => conceptId === "data-boundary")!.mastery
          : unknownMastery());
        expect(chapter.prerequisiteIds).toEqual(i === 0 ? [] : [book.manifest.chapters[0].id]);
        const markdown = book.chapters.find(({ id }) => id === chapter.id)!.markdown;
        if (hasVault) {
          expect(markdown).toMatch(/가상의 대출 서비스에서 대출 기록의 소유자/);
          expect(markdown).toContain("homelab, java, spring");
        } else {
          expect(markdown).not.toContain("**적용 맥락:**");
        }
        for (const [j, section] of chapter.sections.entries()) {
          const level = hasVault ? expectedLevels[section.conceptId as keyof typeof expectedLevels] : "unknown";
          expect(section.mastery.level).toBe(level);
          expect(curriculum.chapters[i].sections[j].mastery).toEqual(section.mastery);
          expect(drafts.chapters[i].sections[j].mastery).toEqual(section.mastery);
          if (!hasVault) expect(section.mastery).toEqual(unknownMastery());
          const sectionMarkdown = markdown.split(`<a id="${section.id}"></a>`)[1].split(/\n<a id="(?:section|chapter|source)-/)[0];
          expect(sectionMarkdown).toContain(`**학습 모드:** ${modes[level]}`);
          if (hasVault) expect(sectionMarkdown).toMatch(/\*\*가상 예시·질문:\*\* .*가상 프로젝트\\?: 대출 서비스/);
          for (const evidence of section.mastery.evidence) {
            expect(Object.keys(evidence).sort()).toEqual(["concept", "notePath", "reason"]);
            expect(evidence.concept).toBe(section.conceptId);
          }
        }
      }
    }
  });

  it("lists context-only evidence and excludes unused knowledge from a scoped book", async () => {
    const vault = join(root, "synthetic");
    await note(vault, "10-Projects/Context Only.md",
      "---\ntype: project\nstatus: active\ntags: [batch-job, java, linux]\n---\nToy project.\n");
    await note(vault, "20-Areas/Unused Boundary.md",
      "---\ntags: [data-boundary]\n---\n## Explanation\nDifferent teams own different data.\n");
    const { pack } = await prepareStudyInput({ topic: "msa" });
    const profile = inferLearnerProfile(await scanVault(vault, pack), pack);
    expect(profile.knowledge.find(({ conceptId }) => conceptId === "data-boundary")?.mastery.level).toBe("partial");
    const { manifest } = await runTextbookPipeline({
      topic: "msa", out: join(root, "scoped"), vault, profile, caps: { chapters: 1, sectionsPerChapter: 1 },
    });
    expect(manifest.chapters[0].sections.map(({ conceptId }) => conceptId)).toEqual(["rest"]);
    expect(manifest.referencedNotes).toEqual([{ notePath: "10-Projects/Context Only.md", concepts: [] }]);
  });

  it("serves the same joined fixture mastery and evidence over the loopback reader API", async () => {
    const expected = await runTextbookPipeline({ topic: "msa", out: join(root, "core"), vault: fixtureSelector });
    const api = await startLocalApi({ root: join(root, "jobs"), port: 0 });
    try {
      const signal = AbortSignal.timeout(5_000);
      const post = await fetch(api.baseUrl + "/api/jobs", {
        method: "POST", headers: { "Content-Type": "application/json", Origin: "http://localhost:5173" },
        body: JSON.stringify({ topic: "msa", vaultPath: fixtureSelector, consent: true, level: "beginner", requireOutlineApproval: false }),
        signal,
      });
      expect(post.status).toBe(202);
      const { id } = CreatedJobSchema.parse(await post.json());
      const job = `${api.baseUrl}/api/jobs/${id}`;
      for (;;) {
        const result = GenerationJobSchema.parse(await (await fetch(job, { signal })).json());
        expect(result.status, JSON.stringify(result)).not.toBe("failed");
        if (result.status === "done") break;
        await delay(10, undefined, { signal });
      }
      const open = await fetch(job + "/textbook", { signal });
      expect(open.status).toBe(200);
      const reader = LocalApiTextbookSchema.parse(await open.json());
      expect(reader.manifest).toEqual(expected.manifest);
      expect(reader.manifest.referencedNotes).toEqual(pilotReferences);
      for (const { id, mastery, sections, markdown } of reader.chapters) {
        const manifestChapter = expected.manifest.chapters.find((chapter) => chapter.id === id)!;
        expect({ mastery, sections }).toEqual({ mastery: manifestChapter.mastery, sections: manifestChapter.sections });
        expect(markdown).toContain("**적용 맥락:**");
      }
      expect(JSON.stringify(reader)).not.toContain("fixture-local-plain-prose");
    } finally {
      const closed = new Promise<void>((resolve, reject) => api.server.close((error) => error ? reject(error) : resolve()));
      api.server.closeAllConnections();
      await closed;
    }
  });
});
