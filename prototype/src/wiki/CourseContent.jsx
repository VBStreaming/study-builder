import { ExternalLink, Lightbulb } from "lucide-react";

export function headingDetails(content) {
  const value = String(content).trim();
  const match = /^(#{1,6})\s+(.+)$/u.exec(value);
  return match
    ? {
        level: Math.max(2, Math.min(6, match[1].length)),
        text: match[2].trim(),
      }
    : { level: 2, text: value };
}

export function codeDetails(content) {
  const match = /^\[([^\]]+)\]\n([\s\S]*)$/u.exec(content);
  return match
    ? { language: match[1], source: match[2] }
    : { language: "text", source: content };
}

function linkDetails(source) {
  const match = /^\[([^\]]+)\]\(([^)]+)\)$/u.exec(source);
  return match ? { label: match[1], url: match[2] } : null;
}

function pushTextToken(tokens, value) {
  if (!value) return;
  const previous = tokens.at(-1);
  if (previous?.type === "text") previous.value += value;
  else tokens.push({ type: "text", value });
}

function markerLengthAt(source, index, markerCharacter) {
  let length = 0;
  while (source[index + length] === markerCharacter) length += 1;
  return length;
}

function parseInlineTokens(source) {
  const value = String(source);
  const tokens = [];
  let index = 0;

  while (index < value.length) {
    if (value[index] === "\\" && index + 1 < value.length) {
      pushTextToken(tokens, value[index + 1]);
      index += 2;
      continue;
    }

    if (value[index] === "`") {
      const markerLength = markerLengthAt(value, index, "`");
      const marker = "`".repeat(markerLength);
      const end = value.indexOf(marker, index + markerLength);
      if (end >= 0) {
        let content = value.slice(index + markerLength, end).replaceAll("\n", " ");
        if (content.startsWith(" ") && content.endsWith(" ") && content.trim()) {
          content = content.slice(1, -1);
        }
        tokens.push({ type: "code", value: content });
        index = end + markerLength;
        continue;
      }
    }

    const strongMarker = value.startsWith("**", index)
      ? "**"
      : value.startsWith("__", index)
        ? "__"
        : null;
    if (strongMarker) {
      const end = value.indexOf(strongMarker, index + 2);
      if (end > index + 2) {
        tokens.push({
          type: "strong",
          value: value.slice(index + 2, end),
        });
        index = end + 2;
        continue;
      }
    }

    if (value.startsWith("~~", index)) {
      const end = value.indexOf("~~", index + 2);
      if (end > index + 2) {
        tokens.push({
          type: "strike",
          value: value.slice(index + 2, end),
        });
        index = end + 2;
        continue;
      }
    }

    if (value[index] === "[") {
      const labelEnd = value.indexOf("](", index + 1);
      const urlEnd = labelEnd >= 0 ? value.indexOf(")", labelEnd + 2) : -1;
      if (labelEnd > index + 1 && urlEnd > labelEnd + 2) {
        tokens.push({
          type: "link",
          label: value.slice(index + 1, labelEnd),
          url: value.slice(labelEnd + 2, urlEnd),
        });
        index = urlEnd + 1;
        continue;
      }
    }

    const emphasisMarker = value[index] === "*" || value[index] === "_"
      ? value[index]
      : null;
    if (emphasisMarker) {
      const end = value.indexOf(emphasisMarker, index + 1);
      if (end > index + 1) {
        tokens.push({
          type: "emphasis",
          value: value.slice(index + 1, end),
        });
        index = end + 1;
        continue;
      }
    }

    pushTextToken(tokens, value[index]);
    index += 1;
  }

  return tokens;
}

function renderInlineTokens(tokens, props, keyPrefix = "inline", depth = 0) {
  return tokens.map((token, index) => {
    const key = `${keyPrefix}-${index}`;
    if (token.type === "text") return token.value;
    if (token.type === "code") {
      return (
        <code className="course-inline-code" key={key}>
          {token.value}
        </code>
      );
    }
    if (token.type === "link") {
      const link = linkDetails(`[${token.label}](${token.url})`);
      if (!link) return token.label;
      const internal = /^study-builder:\/\/page\/(.+)$/u.exec(link.url);
      const safeExternal = /^(?:https?:\/\/|mailto:)/iu.test(link.url);
      if (!internal && !safeExternal) return token.label;
      return (
        <button
          key={key}
          type="button"
          className="course-inline-link"
          onClick={(event) => {
            if (internal) void props.onSelectDocument?.(internal[1], event);
            else void props.onOpenExternal?.(link.url);
          }}
        >
          {renderInlineTokens(
            parseInlineTokens(link.label),
            props,
            `${key}-label`,
            depth + 1,
          )}
          {!internal ? <ExternalLink size={13} aria-hidden="true" /> : null}
        </button>
      );
    }

    const nested =
      depth >= 4
        ? token.value
        : renderInlineTokens(
            parseInlineTokens(token.value),
            props,
            key,
            depth + 1,
          );
    if (token.type === "strong") return <strong key={key}>{nested}</strong>;
    if (token.type === "emphasis") return <em key={key}>{nested}</em>;
    if (token.type === "strike") return <del key={key}>{nested}</del>;
    return token.value;
  });
}

export function InlineCourseText(props) {
  return renderInlineTokens(parseInlineTokens(props.children), props);
}

function listLineDetails(line) {
  const unordered = /^(\s*)[-+*]\s+(?:\[([ xX])\]\s+)?(.+)$/u.exec(line);
  if (unordered) {
    return {
      ordered: false,
      indent: Math.floor(unordered[1].replaceAll("\t", "  ").length / 2),
      checked: unordered[2] ? unordered[2].toLowerCase() === "x" : null,
      text: unordered[3],
      number: null,
    };
  }
  const ordered = /^(\s*)(\d+)[.)]\s+(.+)$/u.exec(line);
  if (ordered) {
    return {
      ordered: true,
      indent: Math.floor(ordered[1].replaceAll("\t", "  ").length / 2),
      checked: null,
      text: ordered[3],
      number: Number(ordered[2]),
    };
  }
  return null;
}

function isDivider(line) {
  return /^\s{0,3}(?:(?:-\s*){3,}|(?:\*\s*){3,}|(?:_\s*){3,})$/u.test(line);
}

function parseFlowBlocks(content) {
  const lines = String(content)
    .replaceAll("\r\n", "\n")
    .replaceAll("\r", "\n")
    .split("\n");
  const blocks = [];
  let index = 0;

  while (index < lines.length) {
    if (!lines[index].trim()) {
      index += 1;
      continue;
    }

    const list = listLineDetails(lines[index]);
    if (list) {
      const items = [];
      const ordered = list.ordered;
      while (index < lines.length) {
        const item = listLineDetails(lines[index]);
        if (!item || item.ordered !== ordered) break;
        items.push(item);
        index += 1;
      }
      blocks.push({
        type: "list",
        ordered,
        start: ordered ? items[0].number : undefined,
        items,
      });
      continue;
    }

    if (/^\s*>\s?/u.test(lines[index])) {
      const quoteLines = [];
      while (index < lines.length && /^\s*>\s?/u.test(lines[index])) {
        quoteLines.push(lines[index].replace(/^\s*>\s?/u, ""));
        index += 1;
      }
      blocks.push({ type: "quote", text: quoteLines.join(" ") });
      continue;
    }

    if (isDivider(lines[index])) {
      blocks.push({ type: "divider" });
      index += 1;
      continue;
    }

    const paragraph = [];
    while (
      index < lines.length &&
      lines[index].trim() &&
      !listLineDetails(lines[index]) &&
      !/^\s*>\s?/u.test(lines[index]) &&
      !isDivider(lines[index])
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    if (paragraph.length > 0) {
      blocks.push({ type: "paragraph", text: paragraph.join(" ") });
    }
  }

  return blocks;
}

function renderFlowBlock(block, index, props) {
  const key = `flow-${index}`;
  if (block.type === "list") {
    const List = block.ordered ? "ol" : "ul";
    return (
      <List
        className={`course-list ${block.ordered ? "ordered" : "unordered"}`}
        start={block.ordered ? block.start : undefined}
        key={key}
      >
        {block.items.map((item, itemIndex) => (
          <li
            className={item.checked === null ? "" : "course-task-item"}
            key={`${key}-${itemIndex}`}
            style={{ "--course-list-depth": Math.min(item.indent, 4) }}
          >
            {item.checked === null ? null : (
              <input
                type="checkbox"
                checked={item.checked}
                readOnly
                tabIndex={-1}
                aria-label={item.checked ? "완료된 항목" : "미완료 항목"}
              />
            )}
            <span>
              <InlineCourseText {...props}>{item.text}</InlineCourseText>
            </span>
          </li>
        ))}
      </List>
    );
  }
  if (block.type === "quote") {
    return (
      <aside className="course-callout" key={key}>
        <Lightbulb size={17} aria-hidden="true" />
        <p>
          <InlineCourseText {...props}>{block.text}</InlineCourseText>
        </p>
      </aside>
    );
  }
  if (block.type === "divider") {
    return <hr className="course-divider" key={key} />;
  }
  return (
    <div className="course-paragraphs" key={key}>
      <p>
        <InlineCourseText {...props}>{block.text}</InlineCourseText>
      </p>
    </div>
  );
}

export function CourseParagraph(props) {
  return <>{parseFlowBlocks(props.content).map((block, index) => renderFlowBlock(block, index, props))}</>;
}
