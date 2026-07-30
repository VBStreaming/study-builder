function defaultId() {
  return String(crypto.randomUUID());
}

export function parseMarkdownDocument(fileName, source, createId = defaultId) {
  const lines = source.replaceAll("\r\n", "\n").replaceAll("\r", "\n").split("\n");
  const blocks = [];
  let title = fileName.replace(/\.md$/iu, "").trim() || "가져온 문서";
  let hasTitle = false;
  let paragraph = [];
  let code = null;

  const append = (type, content) => {
    blocks.push({ id: createId(), type, content });
  };
  const flushParagraph = () => {
    if (paragraph.length > 0) append("paragraph", paragraph.join("\n").trim());
    paragraph = [];
  };

  for (const line of lines) {
    if (code !== null) {
      if (/^```/u.test(line)) {
        append("code", code.join("\n"));
        code = null;
      } else {
        code.push(line);
      }
      continue;
    }
    if (/^```/u.test(line)) {
      flushParagraph();
      code = [];
      continue;
    }
    const heading = /^(#{1,6})\s+(.+)$/u.exec(line);
    if (heading) {
      flushParagraph();
      if (heading[1] === "#" && !hasTitle && blocks.length === 0) {
        title = heading[2].trim();
        hasTitle = true;
      } else {
        append("heading", heading[2].trim());
      }
      continue;
    }
    if (line.trim() === "") flushParagraph();
    else paragraph.push(line);
  }

  if (code !== null) append("code", code.join("\n"));
  flushParagraph();
  return { title: title.slice(0, 200), blocks };
}
