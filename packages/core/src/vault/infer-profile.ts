import { ApplicationContextProjectionSchema } from "../domain/outline-proposal.js";
import type { LearnerProfile } from "../domain/profile.js";
import type { SourcePack } from "../domain/source-pack.js";
import type { VaultIndex, VaultIndexedNote } from "../domain/vault-index.js";
import { SCHEMA_VERSION, unknownMastery } from "../domain/wire.js";
import type { Mastery } from "../domain/wire.js";

function inferMastery(concept: string, notes: readonly VaultIndexedNote[]): Mastery {
  const matches = notes.flatMap(({ notePath, concepts }) => {
    const match = concepts.find(({ conceptId }) => conceptId === concept);
    return match ? [{ notePath, signals: match.signals }] : [];
  });
  const applied = matches.find(({ signals }) => signals.includes("implementation"));
  const explained = matches.find(({ signals, notePath }) =>
    signals.includes("explanation") && notePath !== applied?.notePath);
  const evidence = [
    ...(applied ? [{ notePath: applied.notePath, concept, reason: "applied-in-active-project" }] : []),
    ...(explained ? [{ notePath: explained.notePath, concept, reason: "explained-in-note" }] : []),
  ];
  if (evidence.length === 2) return { level: "known", confidence: 0.85, evidence };
  if (evidence.length === 1) return { level: "partial", confidence: 0.55, evidence };
  if (!matches.length) return unknownMastery();
  return {
    level: "unknown", confidence: 0.2,
    evidence: [{ notePath: matches[0].notePath, concept, reason: "weak-mention" }],
  };
}

function inferContext(notes: readonly VaultIndexedNote[]): LearnerProfile["context"] {
  const vocabulary = ApplicationContextProjectionSchema.shape;
  for (const note of notes) {
    if (note.type !== "project" || note.status !== "active" || !note.notePath.startsWith("10-Projects/")) continue;
    const tags = new Set(note.tags);
    const kinds = vocabulary.projectKind.options.filter((tag) => tags.has(tag));
    if (kinds.length !== 1) continue;
    return {
      projectKind: kinds[0],
      stack: vocabulary.stack.element.options.filter((tag) => tags.has(tag)),
      infra: vocabulary.infra.element.options.filter((tag) => tags.has(tag)),
      supportingNotes: [note.notePath],
    };
  }
  return undefined;
}

/** Derive mastery and a separate, allowlisted application context from a local scanner index. */
export function inferLearnerProfile(index: VaultIndex, pack: SourcePack): LearnerProfile {
  const notes = index.notes.toSorted((a, b) => a.notePath < b.notePath ? -1 : a.notePath > b.notePath ? 1 : 0);
  const context = inferContext(notes);
  return {
    schemaVersion: SCHEMA_VERSION,
    knowledge: pack.concepts.map(({ id: conceptId }) => ({ conceptId, mastery: inferMastery(conceptId, notes) })),
    ...(context ? { context } : {}),
  };
}
