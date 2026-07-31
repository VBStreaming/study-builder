import { describe, expect, it } from "vitest";
import { parseMarkdownDocument } from "../../src/wiki/markdown.js";

describe("parseMarkdownDocument", () => {
  it("uses the first h1 as the title and preserves heading levels and fence languages", () => {
    let id = 0;

    expect(
      parseMarkdownDocument(
        "fallback.md",
        [
          "# 실제 문서",
          "",
          "## 시작",
          "본문에서 `inlineCode()`를 설명합니다.",
          "",
          "```java",
          "class App {}",
          "```",
        ].join("\r\n"),
        () => `block-${++id}`,
      ),
    ).toEqual({
      title: "실제 문서",
      blocks: [
        { id: "block-1", type: "heading", content: "## 시작" },
        {
          id: "block-2",
          type: "paragraph",
          content: "본문에서 `inlineCode()`를 설명합니다.",
        },
        {
          id: "block-3",
          type: "code",
          content: "[java]\nclass App {}",
        },
      ],
    });
  });

  it("imports Markdown tables and standalone HTTP sources as editable blocks", () => {
    let id = 0;

    expect(
      parseMarkdownDocument(
        "reference.md",
        [
          "| 이름 | 값 |",
          "| --- | --- |",
          "| Spring | `Boot | JPA` |",
          "",
          "[Spring 문서](https://spring.io/projects/spring-boot)",
        ].join("\n"),
        () => `block-${++id}`,
      ).blocks,
    ).toEqual([
      {
        id: "block-1",
        type: "table",
        content: "이름\t값\nSpring\t`Boot | JPA`",
      },
      {
        id: "block-2",
        type: "source",
        content: "Spring 문서\nhttps://spring.io/projects/spring-boot",
      },
    ]);
  });

  it("keeps ordered, unordered, task, quote, and divider syntax for the renderer", () => {
    let id = 0;

    expect(
      parseMarkdownDocument(
        "lists.md",
        [
          "- 첫 번째",
          "+ 두 번째",
          "  - 중첩 항목",
          "",
          "3. 세 번째부터 시작",
          "4. 다음 항목",
          "",
          "- [x] 완료",
          "- [ ] 미완료",
          "",
          "> 중요한 설명입니다.",
          "",
          "---",
        ].join("\n"),
        () => `block-${++id}`,
      ).blocks,
    ).toEqual([
      {
        id: "block-1",
        type: "paragraph",
        content: "- 첫 번째\n+ 두 번째\n  - 중첩 항목",
      },
      {
        id: "block-2",
        type: "paragraph",
        content: "3. 세 번째부터 시작\n4. 다음 항목",
      },
      {
        id: "block-3",
        type: "paragraph",
        content: "- [x] 완료\n- [ ] 미완료",
      },
      {
        id: "block-4",
        type: "paragraph",
        content: "> 중요한 설명입니다.",
      },
      { id: "block-5", type: "paragraph", content: "---" },
    ]);
  });

  it("supports tilde fences and keeps an unclosed fence instead of dropping it", () => {
    let id = 0;

    expect(
      parseMarkdownDocument(
        "code.md",
        ["~~~kotlin", "val name = \"Study\"", "~~~", "", "```sql", "select 1;"].join(
          "\n",
        ),
        () => `block-${++id}`,
      ).blocks,
    ).toEqual([
      {
        id: "block-1",
        type: "code",
        content: '[kotlin]\nval name = "Study"',
      },
      { id: "block-2", type: "code", content: "[sql]\nselect 1;" },
    ]);
  });
});
