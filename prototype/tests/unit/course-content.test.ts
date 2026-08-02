import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import {
  SPRING_COURSE_METADATA,
  SPRING_COURSE_WIKI_DOCUMENTS,
} from "../../electron/storage/spring-course-seed.js";
import { practiceSteps } from "../../src/practice/practiceData.js";

describe("Spring course content pack", () => {
  it("preserves the complete one-time Notion snapshot", async () => {
    const contentMap = JSON.parse(
      await readFile(
        new URL(
          "../../resources/course-sources/spring-course/content-map.json",
          import.meta.url,
        ),
        "utf8",
      ),
    );

    expect(contentMap.documents).toHaveLength(16);
    expect(contentMap.documents.reduce(
      (sum: number, document: { sourceCharacters: number }) =>
        sum + document.sourceCharacters,
      0,
    )).toBe(170_447);
    expect(contentMap.documents.reduce(
      (sum: number, document: { generatedBlocks: number }) =>
        sum + document.generatedBlocks,
      0,
    )).toBe(1_527);
    expect(contentMap.documents.reduce(
      (sum: number, document: { codeBlocks: number }) =>
        sum + document.codeBlocks,
      0,
    )).toBe(362);
    expect(contentMap.documents.reduce(
      (sum: number, document: { tables: number }) => sum + document.tables,
      0,
    )).toBe(60);
  });

  it("keeps hierarchy and every practice linked to a real source section", () => {
    const documentIds = new Set(SPRING_COURSE_METADATA.map((document) => document.id));
    expect(SPRING_COURSE_METADATA).toHaveLength(16);
    expect(SPRING_COURSE_WIKI_DOCUMENTS).toHaveLength(16);
    expect(SPRING_COURSE_METADATA.filter((document) => document.parentId === null))
      .toHaveLength(1);
    expect(SPRING_COURSE_METADATA.every(
      (document) => document.parentId === null || documentIds.has(document.parentId),
    )).toBe(true);
    const generatedText = SPRING_COURSE_WIKI_DOCUMENTS
      .map((document) => document.blocks.map((block) => block.content).join("\n"))
      .join("\n");
    expect(generatedText).not.toContain("https://app.notion.com/p/");
    expect(generatedText).toContain(
      "[인증·인가·Filter·JWT](study-builder://page/spring-chapter-06-auth)",
    );
    expect(practiceSteps).toHaveLength(18);

    for (const step of practiceSteps) {
      expect(step.deliverable.length, `${step.title}: deliverable`).toBeGreaterThan(4);
      expect(step.requirements.length, `${step.title}: requirements`).toBeGreaterThanOrEqual(2);
      expect(step.acceptance.length, `${step.title}: acceptance`).toBeGreaterThanOrEqual(2);
      const document = SPRING_COURSE_WIKI_DOCUMENTS.find(
        (candidate) => candidate.id === step.pageId,
      );
      expect(document, step.pageId).toBeDefined();
      expect(document?.blocks.some(
        (block) =>
          block.kind === "heading" &&
          block.content.includes(step.sectionHeading),
      ), `${step.title}: ${step.sectionHeading}`).toBe(true);
    }
  });
});
