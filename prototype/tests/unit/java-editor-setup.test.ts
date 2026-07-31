import { describe, expect, it } from "vitest";
import {
  editorOptionsForPath,
  editorStatusForPath,
  JAVA_SPRING_SNIPPETS,
} from "../../src/practice/java-editor-setup.js";

describe("Java editor setup", () => {
  it("uses four-space indentation for Java", () => {
    expect(editorOptionsForPath("src/main/java/example/App.java")).toMatchObject({
      tabSize: 4,
      insertSpaces: true,
      formatOnPaste: true,
      formatOnType: true,
    });
  });

  it("keeps two-space indentation for YAML", () => {
    expect(editorOptionsForPath("src/main/resources/application.yaml")).toMatchObject({
      tabSize: 2,
      insertSpaces: true,
    });
  });

  it("registers the required Spring learning snippets", () => {
    const labels = JAVA_SPRING_SNIPPETS.map((snippet) => snippet.label);
    expect(labels).toEqual(expect.arrayContaining([
      "springapp",
      "restcontroller",
      "getmapping",
      "postmapping",
      "service",
      "entity",
      "repository",
      "junit",
    ]));
  });

  it("shows the Java 21 editor status", () => {
    expect(editorStatusForPath("src/main/java/example/App.java")).toEqual({
      language: "Java",
      indentation: "Spaces: 4",
      runtime: "Java 21",
    });
  });
});
