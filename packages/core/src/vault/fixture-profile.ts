import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { LearnerProfile } from "../domain/profile.js";
import type { SourcePack } from "../domain/source-pack.js";
import { validateOutputPaths } from "../pipeline/output-lease.js";
import { scanVault } from "./index.js";
import { inferLearnerProfile } from "./infer-profile.js";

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
  return inferLearnerProfile(index, pack);
}

/** Even a no-vault run may not write inside the bundled read-only fixture. */
export function validateFixtureOutput(out: string) {
  return validateOutputPaths({ out, vault: fixtureVaultPath });
}
