import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  exportWireSchema,
  requireSourcePack,
  SourcePackSchema,
  unknownMastery,
  validateSourcePack,
  wireSchemas,
} from "@study-builder/core";

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
}

const schemas = Object.entries(wireSchemas);
const vectors = readJson("../contracts/v1/vectors.json") as Record<string, {
  good: unknown[];
  bad: unknown[];
}>;

describe("v1 wire contracts", () => {
  it("ships golden vectors for every wire schema", () => {
    expect(Object.keys(vectors).sort()).toEqual(schemas.map(([name]) => name).sort());
  });

  it("keeps Korean examples readable in the checked-in vectors", () => {
    const text = readFileSync(new URL("../contracts/v1/vectors.json", import.meta.url), "utf8");
    expect(text).toContain("서비스 경계");
    for (const [, hex] of text.matchAll(/\\u([0-9a-f]{4})/gi)) {
      expect(String.fromCharCode(parseInt(hex, 16))).not.toMatch(/[가-힣]/u);
    }
  });

  it.each(schemas.filter(([name]) => name !== "practice-spec"))("%s schema matches the checked-in Draft 2020-12 export", (name, schema) => {
    const exported = exportWireSchema(schema);
    expect(exported.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(exported).toEqual(readJson(`../contracts/v1/${name}.schema.json`));
  });

  it("pins the exact team-owned practice schema instead of regenerating it", () => {
    const bytes = readFileSync(new URL("../contracts/v1/practice-spec.schema.json", import.meta.url));
    expect(createHash("sha256").update(bytes).digest("hex"))
      .toBe("2f50711a7a005965a063c91acd13166c8e622d1fed23a016aba46d9294c26284");
  });

  it.each(schemas)("%s accepts only the good golden vectors", (name, schema) => {
    const { good, bad } = vectors[name];
    expect(good.length).toBeGreaterThan(0);
    expect(bad.length).toBeGreaterThan(0);
    for (const value of good) expect(schema.safeParse(value).success).toBe(true);
    for (const value of bad) expect(schema.safeParse(value).success).toBe(false);
  });

  it("requires a chapter intro, allows an empty intro and accepts omitted objectives", () => {
    const schema = wireSchemas["local-api-lesson"];
    const { id, title, steps } = schema.parse(vectors["local-api-lesson"].good[0]).chapters[0];
    const accepts = (fields: Record<string, unknown>) =>
      schema.safeParse({ chapters: [{ id, title, steps, ...fields }] }).success;
    expect(accepts({})).toBe(false);
    expect(accepts({ intro: "" })).toBe(true);
    expect(accepts({ intro: "", objectives: [{ id: "identify-data-owner" }] })).toBe(false);
  });

  it("accepts nonempty lists of title links to chapter content steps", () => {
    const schema = wireSchemas["local-api-lesson"];
    const chapter = schema.parse(vectors["local-api-lesson"].good[0]).chapters[0];
    const accepts = (links: unknown) => schema.safeParse({ chapters: [{ ...chapter, links }] }).success;
    const link = { text: chapter.title, stepId: "service-boundary/content" };
    expect(accepts([link])).toBe(true);
    expect(accepts([])).toBe(false);
    expect(accepts([{ ...link, text: " " }])).toBe(false);
    for (const stepId of ["chapter-1/quiz", "./chapter-1.md", "#step/chapter-1/content", "chapter/1/content"]) {
      expect(accepts([{ ...link, stepId }])).toBe(false);
    }
  });

  it("serializes default mastery as unknown without inventing evidence", () => {
    const mastery = unknownMastery();
    expect(JSON.stringify(mastery)).toBe('{"level":"unknown","confidence":0,"evidence":[]}');
    expect(wireSchemas.mastery.parse(mastery)).toEqual(mastery);
    expect(unknownMastery().evidence).not.toBe(mastery.evidence);
  });
});

const msa = SourcePackSchema.parse(readJson("../content/packs/msa.v1.json"));
const colors = SourcePackSchema.parse(readJson("../fixtures/packs/colors.v1.json"));

describe("source pack semantics", () => {
  it.each([msa, colors])("$id pack has a fact and objective for every concept", (candidate) => {
    const pack = requireSourcePack(candidate.topicAliases[0], candidate);
    for (const { id } of pack.concepts) {
      expect(pack.objectives.some(({ conceptIds }) => conceptIds.includes(id))).toBe(true);
      expect(pack.facts.some(({ conceptId }) => conceptId === id)).toBe(true);
    }
  });

  it("matches normalized aliases and never falls back from a mismatched or missing pack", () => {
    expect(requireSourcePack("  ＭＳＡ  ", msa).id).toBe("msa");
    expect(() => requireSourcePack("colors", msa)).toThrow(expect.objectContaining({
      code: "SOURCE_PACK_REQUIRED",
    }));
    expect(() => requireSourcePack("colors")).toThrow(expect.objectContaining({
      code: "SOURCE_PACK_REQUIRED",
    }));
  });

  it.each(["concepts", "objectives", "sources", "facts"] as const)("rejects duplicate %s IDs", (field) => {
    const duplicate = { ...msa, [field]: [...msa[field], msa[field][0]] };
    expect(SourcePackSchema.safeParse(duplicate).success).toBe(true);
    expect(() => validateSourcePack(duplicate)).toThrow(expect.objectContaining({
      code: "INVALID_SOURCE_PACK", issue: "duplicate-id",
    }));
  });

  it("rejects duplicate normalized topic aliases and repeated objective refs", () => {
    const alias = { ...msa, topicAliases: ["MSA", " ＭＳＡ "] };
    expect(() => validateSourcePack(alias)).toThrow(expect.objectContaining({ issue: "duplicate-topic-alias" }));
    const concept = msa.objectives[0].conceptIds[0];
    const objective = { ...msa.objectives[0], conceptIds: [concept, concept] };
    expect(() => validateSourcePack({ ...msa, objectives: [objective] })).toThrow(
      expect.objectContaining({ issue: "duplicate-objective-concept" }),
    );
  });

  it.each([
    ["objective concept", { objectives: [{ ...msa.objectives[0], conceptIds: ["missing"] }] }, "unknown-concept"],
    ["fact concept", { facts: [{ ...msa.facts[0], conceptId: "missing" }] }, "unknown-concept"],
    ["fact source", { facts: [{ ...msa.facts[0], sourceId: "missing" }] }, "unknown-source"],
    ["source locator", { sources: [{ ...msa.sources[0], locator: "" }] }, "wire-shape"],
  ])("rejects a missing %s", (_name, change, issue) => {
    expect(() => validateSourcePack({ ...msa, ...change })).toThrow(expect.objectContaining({
      code: "INVALID_SOURCE_PACK", issue,
    }));
  });
});
