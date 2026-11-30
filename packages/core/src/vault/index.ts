import { posix } from "node:path";
import { validateSourcePack } from "../domain/source-pack.js";
import type { SourcePack } from "../domain/source-pack.js";
import { VaultIndexSchema } from "../domain/vault-index.js";
import type { VaultConceptSignal, VaultIndex, VaultLink } from "../domain/vault-index.js";
import { SCHEMA_VERSION } from "../domain/wire.js";
import { normalizeTerm, parseMarkdown } from "./markdown.js";
import type { ParsedMarkdown } from "./markdown.js";
import { VaultScanError, walkVault } from "./walk.js";

export { VaultScanError } from "./walk.js";

type Note = ParsedMarkdown & { readonly notePath: string };
const rootKey = /^(?:00-inbox|10-projects|20-areas|30-knowledge)(?:\/|$)/;
const stripMd = (path: string) => path.replace(/\.md$/iu, "");
const foldPath = (path: string) => path.toLowerCase().normalize("NFC");

function indexNotes(notes: readonly Note[]) {
  const byPath = new Map<string, Note>();
  const byName = new Map<string, Set<Note>>();
  for (const note of notes) {
    byPath.set(foldPath(stripMd(note.notePath)), note);
    for (const name of [posix.basename(stripMd(note.notePath)), ...note.aliases]) {
      const key = normalizeTerm(stripMd(name));
      const entries = byName.get(key) ?? new Set();
      entries.add(note);
      byName.set(key, entries);
    }
  }
  return { byPath, byName };
}

function resolveLink(from: Note, raw: string, { byPath, byName }: ReturnType<typeof indexNotes>): {
  edge: VaultLink;
  to?: Note;
} {
  const failed = (status: "unresolved" | "ambiguous") => ({ edge: { from: from.notePath, status } });
  const link = raw.split("|", 1)[0].trim();
  const separator = link.indexOf("#");
  const target = (separator === -1 ? link : link.slice(0, separator)).trim();
  const heading = separator === -1 ? undefined : normalizeTerm(link.slice(separator + 1));
  if ((!target && !heading) || heading === "" || /^[A-Za-z]:/.test(target)
      || target.startsWith("/") || /[\\\x00-\x1f\x7f]/u.test(target)) return failed("unresolved");

  let found: Note | undefined;
  if (!target) {
    found = from;
  } else if (target.includes("/")) {
    if (target.includes("//")) return failed("unresolved");
    const normalized = posix.normalize(rootKey.test(foldPath(target))
      ? target : posix.join(posix.dirname(from.notePath), target));
    if (!rootKey.test(foldPath(normalized))) return failed("unresolved");
    found = byPath.get(foldPath(stripMd(normalized)));
  } else {
    const candidates = byName.get(normalizeTerm(stripMd(target)));
    if (candidates && candidates.size > 1) return failed("ambiguous");
    found = candidates?.values().next().value;
  }
  if (!found) return failed("unresolved");

  const edge = { from: from.notePath, status: "resolved" as const, to: found.notePath };
  if (heading !== undefined) {
    const matches = found.headings.get(heading);
    if (!matches?.length) return failed("unresolved");
    if (matches.length > 1) return failed("ambiguous");
    return { edge: { ...edge, heading: matches[0] }, to: found };
  }
  return { edge, to: found };
}

function conceptCatalog(pack: SourcePack) {
  const canonical = new Map(pack.concepts.map(({ id }) => [normalizeTerm(id), id]));
  const terms = new Map<string, string | null>(canonical);
  for (const { id, label, aliases } of pack.concepts) {
    for (const value of [label, ...aliases]) {
      const key = normalizeTerm(value);
      if (canonical.has(key)) continue;
      const before = terms.get(key);
      terms.set(key, before === undefined || before === id ? id : null);
    }
  }
  const escaped = [...terms].filter(([, id]) => id !== null).map(([key]) => key)
    .sort((a, b) => b.length - a.length).map((key) => key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const word = "[\\p{L}\\p{M}\\p{N}_]";
  const mentions = new RegExp(`(?<!${word})(?:${escaped.join("|")})(?!${word})`, "gu");
  return {
    identify: (value: string) => terms.get(normalizeTerm(value)) ?? undefined,
    mentions: (body: string) => [...new Set(Array.from(
      body.matchAll(mentions), ([token]) => terms.get(token),
    ).filter((id): id is string => typeof id === "string"))],
  };
}

function makeGraph(pack: SourcePack, notes: readonly Note[]) {
  const catalog = conceptCatalog(pack);
  const index = indexNotes(notes);
  const allLinks: VaultLink[] = [];
  const tagsHave = (tag: string) => catalog.identify(tag) ?? catalog.identify(tag.split("/").at(-1)!);
  const noteHas = (note: Note) => new Set([
    ...note.tags.map(tagsHave),
    ...[posix.basename(stripMd(note.notePath)), ...note.aliases].map(catalog.identify),
  ].filter((id): id is string => id !== undefined));
  const linkedConcepts = new Map(notes.map((note) => [note, noteHas(note)]));
  const cmp = (left: string, right: string) => left < right ? -1 : left === right ? 0 : 1;

  const indexed = notes.map((note) => {
    const { notePath, tags, aliases, type, status, mentionText, explanation } = note;
    const signals = new Map<string, Set<VaultConceptSignal>>();
    const add = (concept: string, signal: VaultConceptSignal) => {
      const set = signals.get(concept) ?? new Set();
      set.add(signal);
      signals.set(concept, set);
    };
    for (const tag of tags) {
      const id = tagsHave(tag);
      if (id === undefined) continue;
      add(id, "tag");
      if (explanation && /^(?:20-Areas|30-Knowledge)\//u.test(notePath)) add(id, "explanation");
    }
    for (const id of catalog.mentions(mentionText)) add(id, "mention");
    for (const link of note.links) {
      const { edge, to } = resolveLink(note, link.raw, index);
      allLinks.push(edge);
      if (!to) continue;
      for (const id of linkedConcepts.get(to) ?? []) {
        add(id, "link");
        if (link.mode === "implementation" && type === "project" && status === "active"
            && notePath.startsWith("10-Projects/")) {
          add(id, "implementation");
        }
      }
    }
    const concepts = [...signals].sort(([a], [b]) => cmp(a, b))
      .map(([conceptId, values]) => ({ conceptId, signals: [...values].sort() }));
    return { notePath, tags, aliases, ...(type ? { type } : {}), ...(status ? { status } : {}), concepts };
  });
  return { notes: indexed, links: allLinks };
}

/** Build a bounded local graph; raw Markdown and rejected-note paths do not leave this boundary. */
export async function scanVault(root: string, pack: SourcePack): Promise<VaultIndex> {
  const checkedPack = validateSourcePack(pack);
  const walked = await walkVault(root);
  const accepted: Note[] = [];
  const skipped = { ...walked.skipped, malformed: 0, private: 0 };
  let truncated = walked.truncated;
  for (const { notePath, text } of walked.notes) {
    const note = parseMarkdown(text);
    if (typeof note === "string") {
      skipped[note]++;
    } else {
      truncated ||= note.truncated;
      accepted.push({ ...note, notePath });
    }
  }
  const result = VaultIndexSchema.safeParse({
    schemaVersion: SCHEMA_VERSION, ...makeGraph(checkedPack, accepted), skipped, truncated,
  });
  if (!result.success) throw new VaultScanError("VAULT_SCAN_UNAVAILABLE");
  return result.data;
}
