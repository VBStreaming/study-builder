import { describe, expect, it } from "vitest";
import { parseMarkdownDocument } from "../../src/wiki/markdown.js";

describe("parseMarkdownDocument", () => {
  it("uses the first h1 as the title and preserves supported blocks", () => {
    let id = 0;
    expect(parseMarkdownDocument(
      "fallback.md",
      "# 실제 문서\r\n\r\n## 시작\r\n본문입니다.\r\n\r\n```java\r\nclass App {}\r\n```",
      () => `block-${++id}`,
    )).toEqual({
      title: "실제 문서",
      blocks: [
        { id: "block-1", type: "heading", content: "시작" },
        { id: "block-2", type: "paragraph", content: "본문입니다." },
        { id: "block-3", type: "code", content: "class App {}" },
      ],
    });
  });

  it("imports Markdown tables and standalone HTTP sources as editable blocks", () => {
    let id = 0;
    expect(parseMarkdownDocument(
      "reference.md",
      "| 이름 | 값 |\n| --- | --- |\n| Spring | Boot |\n\n[Spring 문서](https://spring.io/projects/spring-boot)",
      () => `block-${++id}`,
    ).blocks).toEqual([
      { id: "block-1", type: "table", content: "이름\t값\nSpring\tBoot" },
      {
        id: "block-2",
        type: "source",
        content: "Spring 문서\nhttps://spring.io/projects/spring-boot",
      },
    ]);
  });
});
