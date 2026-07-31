import { describe, expect, it } from "vitest";
import {
  contextSummary,
  relatedContextPaths,
} from "../../src/practice/assistant-context.js";

describe("assistant related context selection", () => {
  const entries = [
    { kind: "file", relativePath: "build.gradle" },
    { kind: "file", relativePath: "src/main/resources/application.yaml" },
    { kind: "file", relativePath: "src/main/java/a/AuthService.java" },
    { kind: "file", relativePath: "src/main/java/a/AuthController.java" },
    { kind: "file", relativePath: "src/test/java/a/AuthServiceTest.java" },
    { kind: "file", relativePath: ".env" },
    { kind: "file", relativePath: "build/generated/Hidden.java" },
  ];

  it("prioritizes nearby Java and build context while excluding sensitive files", () => {
    const paths = relatedContextPaths(
      entries,
      "src/main/java/a/AuthService.java",
      "src/main/java/a/AuthController.java",
    );

    expect(paths).toContain("src/main/java/a/AuthController.java");
    expect(paths).toContain("src/test/java/a/AuthServiceTest.java");
    expect(paths).toContain("build.gradle");
    expect(paths).not.toContain(".env");
    expect(paths).not.toContain("build/generated/Hidden.java");
  });

  it("describes the approved file scope", () => {
    expect(contextSummary([])).toBe("현재 파일만 전송");
    expect(contextSummary(["a", "b"])).toBe("현재 파일 + 관련 파일 2개");
  });
});
