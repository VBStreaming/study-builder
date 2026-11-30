import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { LearnerProfile } from "../domain/profile.js";
import type { SourcePack } from "../domain/source-pack.js";
import { unknownMastery } from "../domain/wire.js";
import { validateOutputPaths } from "../pipeline/output-lease.js";
import { scanVault } from "./index.js";

export const fixtureSelector = "fixtures/vault-backend-student";
export const fixtureVaultPath = fileURLToPath(new URL("../../../../" + fixtureSelector, import.meta.url));

export class FixtureSelectionError extends Error {
  readonly code = "VAULT_NOT_ALLOWED";
  constructor() { super("VAULT_NOT_ALLOWED"); }
}

/** Compare strings before doing any filesystem I/O on user-supplied selectors. */
export function selectFixtureVault(selector: string): string {
  if (selector !== fixtureSelector && (selector.split(/[\\/]/).includes("..") || resolve(selector) !== fixtureVaultPath)) {
    throw new FixtureSelectionError();
  }
  return fixtureVaultPath;
}

/** Use only the scanner's catalogued signals. Names, prose and aliases are never teaching material. */
export async function loadFixtureProfile(selector: string, pack: SourcePack): Promise<LearnerProfile> {
  const index = await scanVault(selectFixtureVault(selector), pack);
  const knowledge = pack.concepts.map(({ id: conceptId }) => {
    const matches = index.notes.flatMap(({ notePath, concepts }) => {
      const match = concepts.find((c) => c.conceptId === conceptId);
      if (!match) return [];
      const reason = match.signals.includes("implementation") ? "applied-in-active-project"
        : match.signals.includes("explanation") ? "explained-in-note" : "weak-mention";
      return [{ notePath, concept: conceptId, reason }];
    });
    const applied = matches.find((e) => e.reason === "applied-in-active-project");
    const explained = matches.find((e) => e.reason === "explained-in-note");
    const mastery = applied && explained ? { level: "known" as const, confidence: 0.85, evidence: [applied, explained] }
      : applied || explained ? { level: "partial" as const, confidence: 0.55, evidence: [applied ?? explained!] }
      : matches.length ? { level: "unknown" as const, confidence: 0.2, evidence: [matches[0]] }
      : unknownMastery();
    return { conceptId, mastery };
  });
  return { schemaVersion: 1, knowledge };
}

/** Even a no-vault run may not write inside the bundled read-only fixture. */
export function validateFixtureOutput(out: string) {
  return validateOutputPaths({ out, vault: fixtureVaultPath });
}
