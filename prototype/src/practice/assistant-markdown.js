export function visibleAssistantText(source) {
  return source
    .replace(/<study-builder-proposal>[\s\S]*?<\/study-builder-proposal>/gu, "")
    .replace(/<study-builder-proposal>[\s\S]*$/gu, "")
    .trim();
}

export function assistantMarkdownBlocks(source) {
  const lines = visibleAssistantText(source).split(/\r?\n/u);
  const blocks = [];
  let paragraph = [];
  let list = null;
  let code = null;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    blocks.push({ type: "paragraph", content: paragraph.join(" ") });
    paragraph = [];
  };
  const flushList = () => {
    if (list === null) return;
    blocks.push(list);
    list = null;
  };
  const flushCode = () => {
    if (code === null) return;
    blocks.push({ type: "code", content: code.join("\n") });
    code = null;
  };

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      flushParagraph();
      flushList();
      if (code === null) code = [];
      else flushCode();
      continue;
    }
    if (code !== null) {
      code.push(line);
      continue;
    }
    const heading = /^(#{1,3})\s+(.+)$/u.exec(line);
    if (heading !== null) {
      flushParagraph();
      flushList();
      blocks.push({
        type: "heading",
        level: heading[1].length,
        content: heading[2],
      });
      continue;
    }
    const unordered = /^\s*[-*]\s+(.+)$/u.exec(line);
    const ordered = /^\s*\d+[.)]\s+(.+)$/u.exec(line);
    if (unordered !== null || ordered !== null) {
      flushParagraph();
      const type = unordered === null ? "ordered-list" : "unordered-list";
      if (list?.type !== type) {
        flushList();
        list = { type, items: [] };
      }
      list.items.push((unordered ?? ordered)[1]);
      continue;
    }
    if (line.trim() === "") {
      flushParagraph();
      flushList();
      continue;
    }
    paragraph.push(line.trim());
  }

  flushParagraph();
  flushList();
  flushCode();
  return blocks;
}
