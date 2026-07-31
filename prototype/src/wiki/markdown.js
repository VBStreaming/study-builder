function defaultId() {
  return String(crypto.randomUUID());
}

function splitMarkdownRow(line) {
  const source = line.trim().replace(/^\|/u, "").replace(/\|$/u, "");
  const cells = [];
  let cell = "";
  let escaped = false;
  let codeTicks = 0;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];

    if (escaped) {
      cell += character;
      escaped = false;
      continue;
    }

    if (character === "\\") {
      cell += character;
      escaped = true;
      continue;
    }

    if (character === "`") {
      let count = 1;
      while (source[index + count] === "`") count += 1;
      codeTicks = codeTicks === count ? 0 : count;
      cell += "`".repeat(count);
      index += count - 1;
      continue;
    }

    if (character === "|" && codeTicks === 0) {
      cells.push(cell.trim());
      cell = "";
      continue;
    }

    cell += character;
  }

  cells.push(cell.trim());
  return cells;
}

function markdownTable(lines) {
  if (lines.length < 2 || !lines[0].includes("|")) return null;

  const separator = splitMarkdownRow(lines[1]);
  if (
    separator.length === 0 ||
    !separator.every((cell) => /^:?-{3,}:?$/u.test(cell))
  ) {
    return null;
  }

  const rows = [lines[0], ...lines.slice(2)].map(splitMarkdownRow);
  const columns = rows[0]?.length ?? 0;

  return rows.length <= 100 &&
    columns > 0 &&
    columns <= 20 &&
    separator.length === columns &&
    rows.every((row) => row.length === columns)
    ? rows.map((row) => row.join("\t")).join("\n")
    : null;
}

function normalizeFenceLanguage(info) {
  const first = info.trim().split(/\s+/u)[0] ?? "";
  const normalized = first
    .replace(/^\{\.?/u, "")
    .replace(/\}$/u, "")
    .replace(/^\./u, "")
    .trim();
  return normalized || "text";
}

function lineKind(line) {
  if (/^\s*(?:[-+*]|\d+[.)])\s+/u.test(line)) return "list";
  if (/^\s*>\s?/u.test(line)) return "quote";
  return "paragraph";
}

export function parseMarkdownDocument(fileName, source, createId = defaultId) {
  const lines = source
    .replaceAll("\r\n", "\n")
    .replaceAll("\r", "\n")
    .split("\n");
  const blocks = [];
  let title = fileName.replace(/\.md$/iu, "").trim() || "가져온 문서";
  let hasTitle = false;
  let paragraph = [];
  let paragraphKind = null;
  let code = null;

  const append = (type, content) => {
    blocks.push({ id: createId(), type, content });
  };

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      const table = markdownTable(paragraph);
      const sourceLink =
        paragraph.length === 1
          ? /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/u.exec(paragraph[0].trim())
          : null;
      const content = paragraph.join("\n").trim();

      if (table !== null) append("table", table);
      else if (sourceLink) append("source", `${sourceLink[1]}\n${sourceLink[2]}`);
      else if (content) append("paragraph", content);
    }
    paragraph = [];
    paragraphKind = null;
  };

  const appendParagraphLine = (line) => {
    const nextKind = lineKind(line);
    if (paragraph.length > 0 && paragraphKind !== nextKind) flushParagraph();
    paragraphKind = nextKind;
    paragraph.push(line);
  };

  for (const line of lines) {
    if (code !== null) {
      const closingFence = new RegExp(
        `^\\s{0,3}${code.character}{${code.length},}\\s*$`,
        "u",
      );
      if (closingFence.test(line)) {
        append("code", `[${code.language}]\n${code.lines.join("\n")}`);
        code = null;
      } else {
        code.lines.push(line);
      }
      continue;
    }

    const fence = /^\s{0,3}(`{3,}|~{3,})\s*(.*?)\s*$/u.exec(line);
    if (fence) {
      flushParagraph();
      code = {
        character: fence[1][0],
        length: fence[1].length,
        language: normalizeFenceLanguage(fence[2]),
        lines: [],
      };
      continue;
    }

    const heading = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/u.exec(line);
    if (heading) {
      flushParagraph();
      const headingText = heading[2].trim();
      if (heading[1] === "#" && !hasTitle && blocks.length === 0) {
        title = headingText;
        hasTitle = true;
      } else {
        const level = Math.max(2, Math.min(6, heading[1].length));
        append("heading", `${"#".repeat(level)} ${headingText}`);
      }
      continue;
    }

    if (/^\s{0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/u.test(line)) {
      flushParagraph();
      append("paragraph", "---");
      continue;
    }

    if (line.trim() === "") {
      flushParagraph();
      continue;
    }

    appendParagraphLine(line);
  }

  if (code !== null) {
    append("code", `[${code.language}]\n${code.lines.join("\n")}`);
  }
  flushParagraph();

  return { title: title.slice(0, 200), blocks };
}
