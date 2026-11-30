import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  AssessmentsSchema, createVerificationStage, CurriculumSchema, DraftsSchema, prepareStudyInput,
  runTextbookPipeline,
} from "@study-builder/core";
import { renderBundle } from "../packages/core/src/pipeline/render.js";

describe("reviewed pack is the concept dictionary for every local artifact", () => {
  let out: string;
  let book: Awaited<ReturnType<typeof runTextbookPipeline>>;
  let input: Awaited<ReturnType<typeof prepareStudyInput>>;
  beforeAll(async () => {
    out = await mkdtemp(join(tmpdir(), "study-concepts-"));
    input = await prepareStudyInput({ topic: "MSA" });
    book = await runTextbookPipeline({ topic: "MSA", out });
  });
  afterAll(async () => { await rm(out, { recursive: true, force: true }); });

  it.each(["curriculum", "drafts", "chapter-evidence", "section-evidence"])("rejects %s with a typed verification failure", async (field) => {
    const outputs = new Map(book.outputs);
    const curriculum = CurriculumSchema.parse(outputs.get("curriculum"));
    const drafts = DraftsSchema.parse(outputs.get("drafts"));
    const evidence = { notePath: "10-Projects/example.md", reason: "test", concept: "not-in-pack" };
    if (field === "curriculum") curriculum.chapters[0].conceptIds = ["not-in-pack"];
    if (field === "drafts") drafts.chapters[0].sections[0].conceptId = "not-in-pack";
    if (field === "chapter-evidence") curriculum.chapters[0].mastery = { level: "partial", confidence: 0.55, evidence: [evidence] };
    if (field === "section-evidence") drafts.chapters[0].sections[0].mastery = { level: "partial", confidence: 0.55, evidence: [evidence] };
    outputs.set("curriculum", curriculum);
    outputs.set("drafts", drafts);
    await expect(createVerificationStage(input).run({ outputs, previous: null, out }))
      .rejects.toMatchObject({ code: "UNKNOWN_CONCEPT_ID", stage: "verification" });
  });

  it("derives quiz concept IDs from verified claims and rejects an unknown ID before rendering", () => {
    const outputs = new Map(book.outputs);
    const assessments = AssessmentsSchema.parse(outputs.get("assessments"));
    const first = assessments.chapters[0].quiz.items[0];
    expect(input.pack.concepts.map((c) => c.id)).toContain(first.conceptIds[0]);
    first.conceptIds = ["not-in-pack"];
    outputs.set("assessments", assessments);
    expect(() => renderBundle(input, outputs)).toThrowError("UNKNOWN_CONCEPT_ID");
  });
});
