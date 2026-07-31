import { describe, expect, it } from "vitest";
import {
  codeLanguageLabel,
  highlightCode,
  normalizeCodeLanguage,
} from "../../src/wiki/syntax-highlighting.js";

describe("syntax highlighting", () => {
  it("normalizes common Markdown fence aliases", () => {
    expect(normalizeCodeLanguage("language-java")).toBe("java");
    expect(normalizeCodeLanguage("kt")).toBe("kotlin");
    expect(normalizeCodeLanguage("c++")).toBe("cpp");
    expect(normalizeCodeLanguage("yml")).toBe("yaml");
    expect(codeLanguageLabel("tsx")).toBe("TSX");
  });

  it("highlights Java keywords, types, annotations, strings, and comments", () => {
    const tokens = highlightCode(
      [
        "@Entity",
        "public class StudyEntity {",
        '  private final String title = "Spring"; // 강의 제목',
        "}",
      ].join("\n"),
      "java",
    );

    expect(tokens).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "annotation", value: "@Entity" }),
        expect.objectContaining({ type: "keyword", value: "public" }),
        expect.objectContaining({ type: "keyword", value: "class" }),
        expect.objectContaining({ type: "type", value: "StudyEntity" }),
        expect.objectContaining({ type: "string", value: '"Spring"' }),
        expect.objectContaining({ type: "comment", value: "// 강의 제목" }),
      ]),
    );
  });

  it("uses language-aware property and variable tokens", () => {
    expect(highlightCode('{"title": true}', "json")).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "property", value: '"title"' }),
        expect.objectContaining({ type: "literal", value: "true" }),
      ]),
    );

    expect(highlightCode('echo "$HOME"', "bash")).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "builtin", value: "echo" }),
      ]),
    );
  });

  it("returns plain text unchanged when no language is specified", () => {
    expect(highlightCode("plain <value>", "text")).toEqual([
      { type: "plain", value: "plain <value>" },
    ]);
  });
});
