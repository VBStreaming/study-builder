import { describe, expect, it } from "vitest"
import {
  ancestorPaths,
  buildVisibleFileRows,
  inlineActionLocation,
  joinRelativePath,
  pathName,
  pathParent,
  userWorkspaceEntries,
} from "../../src/practice/file-tree-model.js"

const entries = [
  { relativePath: "README.md", name: "README.md", kind: "file", depth: 0 },
  { relativePath: "src", name: "src", kind: "directory", depth: 0 },
  { relativePath: "src/main", name: "main", kind: "directory", depth: 1 },
  { relativePath: "src/main/java", name: "java", kind: "directory", depth: 2 },
  { relativePath: "src/main/java/App.java", name: "App.java", kind: "file", depth: 3 },
  { relativePath: "src/test", name: "test", kind: "directory", depth: 1 },
]

describe("Code OSS explorer tree model", () => {
  it("normalizes relative paths", () => {
    expect(pathParent("src/main/java/App.java")).toBe("src/main/java")
    expect(pathName("src/main/java/App.java")).toBe("App.java")
    expect(joinRelativePath("src/main/java", "Study.java")).toBe(
      "src/main/java/Study.java",
    )
    expect(ancestorPaths("src/main/java/App.java")).toEqual([
      "src",
      "src/main",
      "src/main/java",
    ])
  })

  it("shows a hierarchical directory-first tree", () => {
    const expanded = new Set(["src", "src/main", "src/main/java"])
    const rows = buildVisibleFileRows(entries, expanded)

    expect(rows.map((row) => [row.entry.relativePath, row.depth])).toEqual([
      ["src", 0],
      ["src/main", 1],
      ["src/main/java", 2],
      ["src/main/java/App.java", 3],
      ["src/test", 1],
      ["README.md", 0],
    ])
  })

  it("keeps ancestors visible while filtering", () => {
    const rows = buildVisibleFileRows(entries, new Set(), "App.java")
    expect(rows.map((row) => row.entry.relativePath)).toEqual([
      "src",
      "src/main",
      "src/main/java",
      "src/main/java/App.java",
    ])
  })

  it("places inline create and rename editors beside their targets", () => {
    expect(inlineActionLocation({
      type: "create-file",
      initialValue: "src/main/java/NewClass.java",
    })).toEqual({
      parentPath: "src/main/java",
      initialName: "NewClass.java",
      targetPath: "src/main/java/NewClass.java",
    })
    expect(inlineActionLocation({
      type: "rename",
      entry: { relativePath: "src/main/java/App.java" },
    })?.initialName).toBe("App.java")
  })

  it("keeps the internal template marker out of the learner workspace", () => {
    expect(userWorkspaceEntries([
      ...entries,
      {
        relativePath: ".study-builder-template.json",
        name: ".study-builder-template.json",
        kind: "file",
        depth: 0,
      },
    ])).toEqual(entries)
  })
})
