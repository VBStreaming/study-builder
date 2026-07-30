import { describe, expect, it } from "vitest"
import {
  closeEditorTabState,
  isEditorTabDirty,
  removeEditorTabsForEntry,
  renameEditorTabsForEntry,
  updateEditorTab,
  upsertEditorTab,
} from "../../src/practice/editor-tabs.js"

type Tab = {
  readonly relativePath: string
  readonly content: string
  readonly savedContent: string
  readonly revision: number
  readonly conflict: boolean
}

function tab(relativePath: string, content = relativePath): Tab {
  return {
    relativePath,
    content,
    savedContent: content,
    revision: 1,
    conflict: false,
  }
}

describe("editor tab state", () => {
  it("keeps opening order while replacing an already-open buffer", () => {
    const first = tab("src/One.java")
    const second = tab("src/Two.java")
    const opened = upsertEditorTab(upsertEditorTab([], first), second)
    const refreshed = upsertEditorTab(opened, { ...first, revision: 2 })

    expect(refreshed.map((candidate: Tab) => candidate.relativePath)).toEqual([
      "src/One.java",
      "src/Two.java",
    ])
    expect(refreshed[0]?.revision).toBe(2)
  })

  it("preserves independent dirty buffers when another tab is edited", () => {
    const tabs = [tab("One.java"), tab("Two.java")]
    const edited = updateEditorTab(tabs, "One.java", (current: Tab) => ({
      ...current,
      content: "changed",
    }))

    expect(isEditorTabDirty(edited[0])).toBe(true)
    expect(isEditorTabDirty(edited[1])).toBe(false)
    expect(edited[1]).toBe(tabs[1])
  })

  it("selects the right neighbour first when the active tab closes", () => {
    const tabs = [tab("One.java"), tab("Two.java"), tab("Three.java")]

    expect(closeEditorTabState(tabs, "Two.java", "Two.java")).toMatchObject({
      activePath: "Three.java",
      tabs: [tabs[0], tabs[2]],
    })
    expect(closeEditorTabState(tabs, "Three.java", "Three.java")).toMatchObject({
      activePath: "Two.java",
      tabs: [tabs[0], tabs[1]],
    })
  })

  it("renames every open file below a renamed directory", () => {
    const tabs = [
      tab("src/main/App.java"),
      tab("src/test/AppTest.java"),
      tab("README.md"),
    ]
    const renamed = renameEditorTabsForEntry(
      tabs,
      "src/main/App.java",
      "src",
      "source",
    )

    expect(renamed.activePath).toBe("source/main/App.java")
    expect(renamed.tabs.map((candidate: Tab) => candidate.relativePath)).toEqual([
      "source/main/App.java",
      "source/test/AppTest.java",
      "README.md",
    ])
  })

  it("closes every tab below a removed directory and selects the nearest survivor", () => {
    const tabs = [
      tab("README.md"),
      tab("src/main/App.java"),
      tab("src/test/AppTest.java"),
      tab("build.gradle"),
    ]
    const removed = removeEditorTabsForEntry(
      tabs,
      "src/test/AppTest.java",
      "src",
    )

    expect(removed.tabs.map((candidate: Tab) => candidate.relativePath)).toEqual([
      "README.md",
      "build.gradle",
    ])
    expect(removed.activePath).toBe("build.gradle")
  })
})
