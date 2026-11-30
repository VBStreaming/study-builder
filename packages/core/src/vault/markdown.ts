import { VaultNoteStatusSchema, VaultNoteTypeSchema, VaultTagSchema } from "../domain/vault-index.js";
import type { VaultIndexedNote } from "../domain/vault-index.js";

const fieldLimit = 40;
const entryLimit = 32;
const headingLimit = 64;
const privateTag = /^(?:private|sensitive|secret|secrets|credential|credentials|confidential)$/i;
const excludedMetadata = /^(?:archive|archived|template|attachment|daily|textbook|generated)$/iu;
const wikiPattern = /(?<![\\[])\[\[([^\[\]\n]+)\]\](?!\])/gu;
const credentialMarker = /(?:-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----|\b(?:password|passwd|secret|api[-_ ]?key|access[-_ ]?token|client[-_ ]?secret|token|authorization)\s*[:=]\s*[^\s#]+|\bBearer[ \t]+[A-Za-z0-9._-]{8,}|\b(?:AKIA|ASIA)[A-Z0-9]{16}\b|\b(?:gh[pousr]_[A-Za-z0-9]{16,}|sk-(?:proj-)?[A-Za-z0-9_-]{16,}))/iu;

export type SignalHeading = "implementation" | "explanation";
interface MarkdownLink {
  readonly raw: string;
  readonly mode?: SignalHeading;
}

export interface ParsedMarkdown {
  readonly tags: string[];
  readonly aliases: string[];
  readonly type?: VaultIndexedNote["type"];
  readonly status?: VaultIndexedNote["status"];
  readonly headings: ReadonlyMap<string, readonly string[]>;
  readonly links: readonly MarkdownLink[];
  readonly mentionText: string;
  readonly explanation: boolean;
  readonly truncated: boolean;
}

export function normalizeTerm(value: string): string {
  return value.trim().toLowerCase().normalize("NFC").replace(/\p{White_Space}+/gu, " ");
}

function scalar(text: string): string | undefined {
  const trimmed = text.trim();
  if (!trimmed || /[\x00-\x1f\x7f]/u.test(trimmed)) return undefined;
  if (trimmed.startsWith('"')) {
    try {
      const value: unknown = JSON.parse(trimmed);
      if (typeof value === "string" && value.trim() && !/[\x00-\x1f\x7f]/u.test(value)) return value.trim();
    } catch {
      // Arbitrary YAML quoting/escapes are not supported.
    }
    return undefined;
  }
  if (trimmed.startsWith("'")) {
    return /^'(?:[^']|'')*'$/.test(trimmed) && trimmed.slice(1, -1).trim()
      ? trimmed.slice(1, -1).replace(/''/g, "'").trim() : undefined;
  }
  if (/^[[\]{}&*!>|]/u.test(trimmed) || /[:#]\s/u.test(trimmed) || /\s#/u.test(trimmed)) return undefined;
  return trimmed;
}

function inlineList(text: string): string[] | undefined {
  if (!text.endsWith("]")) return undefined;
  const content = text.slice(1, -1);
  if (!content.trim()) return [];
  const tokens: string[] = [];
  let start = 0;
  let hasToken = false;
  let quote: '"' | "'" | undefined;
  for (let i = 0; i < content.length; i++) {
    const char = content[i];
    if (quote) {
      if (quote === '"' && char === "\\") i++;
      else if (quote === "'" && char === "'" && content[i + 1] === "'") i++;
      else if (char === quote) quote = undefined;
    } else if (char === ",") {
      const token = scalar(content.slice(start, i));
      if (!token) return undefined;
      tokens.push(token);
      start = i + 1;
      hasToken = false;
    } else if (/\S/u.test(char)) {
      if ((char === '"' || char === "'") && !hasToken) quote = char;
      hasToken = true;
    }
  }
  const last = quote ? undefined : scalar(content.slice(start));
  return last ? [...tokens, last] : undefined;
}

function frontmatter(lines: readonly string[]) {
  const fields = new Map<string, string | string[]>();
  if (lines[0] !== "---") return { fields, body: lines };
  const end = lines.indexOf("---", 1);
  if (end < 0) return undefined;
  for (let i = 1; i < end; i++) {
    if (/^\s*(?:#.*)?$/.test(lines[i])) continue;
    const match = /^([A-Za-z][A-Za-z0-9_-]{0,63}):[ \t]*(.*)$/u.exec(lines[i]);
    if (!match) return undefined;
    const name = match[1].toLowerCase();
    const value = match[2].trim();
    if (fields.size >= fieldLimit || fields.has(name)) return undefined;
    let parsed: string | string[] | undefined;
    if (value.startsWith("[")) {
      parsed = inlineList(value);
    } else if (value) {
      parsed = scalar(value);
    } else {
      const values: string[] = [];
      for (let line = lines[i + 1]; i + 1 < end && /^ +-[ \t]+/.test(line); line = lines[i + 1]) {
        const item = scalar(line.replace(/^ +-[ \t]+/, ""));
        if (!item) return undefined;
        values.push(item);
        i++;
      }
      parsed = values.length || ["tags", "aliases"].includes(name) ? values : undefined;
    }
    if (parsed === undefined || (Array.isArray(parsed) && ["type", "status", "private", "sensitive"].includes(name))) return undefined;
    fields.set(name, parsed);
  }
  return { fields, body: lines.slice(end + 1) };
}

function fieldList(fields: ReadonlyMap<string, string | string[]>, key: string): string[] {
  const field = fields.get(key);
  return Array.isArray(field) ? field : field === undefined ? [] : [field];
}

function privateTagFound(tag: string): boolean {
  return tag.normalize("NFKC").replace(/^#/, "").split("/").some((part) => privateTag.test(part));
}

function stripInlineCode(line: string): string {
  const runs = [...line.matchAll(/`+/g)];
  if (runs.length < 2) return line;
  const nextRun = new Map<number, number>();
  const closing = runs.map(() => -1);
  for (let index = runs.length - 1; index >= 0; index--) {
    const length = runs[index][0].length;
    closing[index] = nextRun.get(length) ?? -1;
    nextRun.set(length, index);
  }
  const plain: string[] = [];
  let offset = 0;
  for (let index = 0; index < runs.length; index++) {
    const end = closing[index];
    if (end < 0) continue;
    plain.push(line.slice(offset, runs[index].index), " ");
    offset = runs[end].index + runs[end][0].length;
    index = end;
  }
  return plain.join("") + line.slice(offset);
}

function nonCodeBody(lines: readonly string[]): string[] {
  const body: string[] = [];
  let fence: { char: string; length: number } | undefined;
  for (const line of lines) {
    const unquoted = line.replace(/^(?: {0,3}> ?)+/, "");
    const match = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(unquoted);
    if (fence) {
      if (match && match[1][0] === fence.char && match[1].length >= fence.length && !match[2].trim()) fence = undefined;
    } else if (match) {
      fence = { char: match[1][0], length: match[1].length };
    } else {
      // Ignore HTML comments below as well as inline code (not a substitute for filtering credentials).
      body.push(stripInlineCode(line));
    }
  }
  return body.join("\n").replace(/<!--[\s\S]*?(?:-->|$)/g, (comment) => comment.replace(/[^\n]/g, " ")).split("\n");
}

function headingText(value: string): string {
  const text = value.trim();
  let end = text.length;
  while (end > 0 && text[end - 1] === "#") end--;
  if (end < text.length && (end === 0 || /\s/u.test(text[end - 1]))) {
    return text.slice(0, end).trimEnd().normalize("NFC");
  }
  return text.normalize("NFC");
}

function signalHeading(text: string): SignalHeading | undefined {
  if (/^(?:implementation|implementing|구현)(?:\b|\s|$)/iu.test(text)) return "implementation";
  if (/^(?:explanation|explaining|설명)(?:\b|\s|$)/iu.test(text)) return "explanation";
  return undefined;
}

function distinctBounded(values: readonly string[]): string[] {
  return [...new Set(values)].sort().slice(0, entryLimit);
}

export function parseMarkdown(text: string): ParsedMarkdown | "malformed" | "private" | "excluded" {
  if (credentialMarker.test(text.normalize("NFKC"))) return "private";
  const document = frontmatter(text.replace(/^\uFEFF/, "").split(/\r?\n/u));
  if (!document) return "malformed";

  const { fields } = document;
  for (const value of fields.values()) {
    if ((Array.isArray(value) ? value : [value]).some((item) => credentialMarker.test(item.normalize("NFKC")))) {
      return "private";
    }
  }
  const rawTags = fieldList(fields, "tags").map(normalizeTerm);
  const body = nonCodeBody(document.body);
  const bodyTagPattern = /(?<![\p{L}\p{N}\p{M}_/\\#])#([\p{L}\p{N}\p{M}_-]+(?:\/[\p{L}\p{N}\p{M}_-]+)*)/gu;
  for (const line of body) {
    for (const match of line.replace(wikiPattern, " ").matchAll(bodyTagPattern)) rawTags.push(normalizeTerm(match[1]));
  }
  if (rawTags.some(privateTagFound) || ["private", "sensitive"].some((name) => {
    const flag = fields.get(name);
    return typeof flag === "string" && !/^(?:false|no|off|0)$/i.test(flag);
  }) || ["status", "type"].some((key) => fieldList(fields, key).some((value) => privateTag.test(value.normalize("NFKC"))))) return "private";
  if (["type", "status"].some((key) => fieldList(fields, key).some((value) => excludedMetadata.test(value)))) {
    return "excluded";
  }

  const allTags = rawTags.map((tag) => tag.replace(/^#/, ""));
  const allAliases = fieldList(fields, "aliases").map((alias) => alias.normalize("NFC"));
  const tags = distinctBounded(allTags.filter((tag) => VaultTagSchema.safeParse(tag).success));
  const aliases = distinctBounded(allAliases.filter((alias) => alias.length <= 120));
  const type = VaultNoteTypeSchema.safeParse(normalizeTerm(String(fields.get("type") ?? "")));
  const status = VaultNoteStatusSchema.safeParse(normalizeTerm(String(fields.get("status") ?? "")));
  const links: MarkdownLink[] = [];
  const headings = new Map<string, string[]>();
  const stack: { level: number; mode?: SignalHeading }[] = [];
  const prose: string[] = [];
  let explanation = false;
  let truncated = tags.length < new Set(allTags).size || aliases.length < new Set(allAliases).size;

  for (const line of body) {
    const heading = /^ {0,3}(#{1,6})[ \t](.*)$/.exec(line);
    if (heading) {
      const display = headingText(heading[2]);
      const key = normalizeTerm(display);
      const mode = signalHeading(key);
      explanation ||= mode === "explanation";
      while (stack.length && stack.at(-1)!.level >= heading[1].length) stack.pop();
      stack.push({ level: heading[1].length, ...(mode ? { mode } : {}) });
      if (key && display.length <= 120 && (headings.has(key) || headings.size < headingLimit)) {
        const matches = headings.get(key) ?? [];
        if (matches.length < 2) matches.push(display);
        headings.set(key, matches);
      } else if (key) {
        truncated = true;
      }
    }
    const mode = stack.findLast(({ mode }) => mode !== undefined)?.mode;
    prose.push(line.replace(wikiPattern, (_, raw: string) => {
      if (raw.length <= 512 && links.length < entryLimit) links.push({ raw, ...(mode ? { mode } : {}) });
      else truncated = true;
      return " ";
    }).replace(bodyTagPattern, " "));
  }
  return { tags, aliases, ...(type.success ? { type: type.data } : {}), ...(status.success ? { status: status.data } : {}),
    headings, links, mentionText: normalizeTerm(prose.join("\n")), explanation, truncated };
}
