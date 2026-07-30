import { describe, expect, it } from "vitest"
import {
  assistantMarkdownBlocks,
  visibleAssistantText,
} from "../../src/practice/assistant-markdown.js"

describe("assistant Markdown", () => {
  it("renders structure without exposing proposal markup", () => {
    // Regression: ISSUE-013 — assistant Markdown markers were shown as plain text.
    const source = [
      "현재 테스트는 **통과**했습니다.",
      "",
      "1. `11111` 줄을 삭제합니다.",
      "2. 테스트를 다시 실행합니다.",
      "<study-builder-proposal>{\"replacement\":\"secret\"}</study-builder-proposal>",
    ].join("\n")

    expect(visibleAssistantText(source)).not.toContain("study-builder-proposal")
    expect(assistantMarkdownBlocks(source)).toEqual([
      { type: "paragraph", content: "현재 테스트는 **통과**했습니다." },
      {
        type: "ordered-list",
        items: ["`11111` 줄을 삭제합니다.", "테스트를 다시 실행합니다."],
      },
    ])
  })

  it("hides a partially streamed proposal block", () => {
    expect(visibleAssistantText("설명\n<study-builder-proposal>{"))
      .toBe("설명")
  })
})
