import { ExternalLink, Lightbulb } from "lucide-react";

const INLINE_PATTERN =
  /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/gu;

export function headingDetails(content) {
  const match = /^(#{2,4})\s+(.+)$/u.exec(content);
  return match
    ? { level: match[1].length, text: match[2] }
    : { level: 2, text: content };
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

export function InlineCourseText({
  children,
  onSelectDocument,
  onOpenExternal,
}) {
  return String(children).split(INLINE_PATTERN).map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={index}>{part.slice(1, -1)}</code>;
    }
    const link = linkDetails(part);
    if (link) {
      const internal = /^study-builder:\/\/page\/(.+)$/u.exec(link.url);
      return (
        <button
          key={index}
          type="button"
          className="course-inline-link"
          onClick={() => {
            if (internal) void onSelectDocument(internal[1]);
            else void onOpenExternal(link.url);
          }}
        >
          {link.label}
          {!internal ? <ExternalLink size={13} aria-hidden="true" /> : null}
        </button>
      );
    }
    return part;
  });
}

export function CourseParagraph(props) {
  const lines = String(props.content).split("\n").filter((line) => line.trim());
  const ordered = lines.every((line) => /^\d+[.)]\s+/u.test(line));
  const unordered = lines.every((line) => /^[-*]\s+/u.test(line));
  const quote = lines.every((line) => /^>\s?/u.test(line));
  if (ordered || unordered) {
    const List = ordered ? "ol" : "ul";
    return (
      <List className="course-list">
        {lines.map((line, index) => (
          <li key={index}>
            <InlineCourseText {...props}>
              {line.replace(ordered ? /^\d+[.)]\s+/u : /^[-*]\s+/u, "")}
            </InlineCourseText>
          </li>
        ))}
      </List>
    );
  }
  if (quote) {
    return (
      <aside className="course-callout">
        <Lightbulb size={17} aria-hidden="true" />
        <p>
          <InlineCourseText {...props}>
            {lines.map((line) => line.replace(/^>\s?/u, "")).join(" ")}
          </InlineCourseText>
        </p>
      </aside>
    );
  }
  return (
    <div className="course-paragraphs">
      {lines.map((line, index) => (
        <p key={index}>
          <InlineCourseText {...props}>{line}</InlineCourseText>
        </p>
      ))}
    </div>
  );
}
