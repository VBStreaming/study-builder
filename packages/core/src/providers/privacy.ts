import { AsyncLocalStorage } from "node:async_hooks";
import { createRequire } from "node:module";
import { z } from "zod";
import { ApplicationContextProjectionSchema, OutlineProviderInputSchema } from "../domain/outline-proposal.js";
import type { OutlineProviderInput } from "../domain/outline-proposal.js";
import { projectContext } from "../domain/profile.js";
import type { LearnerProfile } from "../domain/profile.js";
import type { SourcePack } from "../domain/source-pack.js";
import { IdSchema } from "../domain/wire.js";
import { ProviderFault, providerStages } from "./port.js";
import type { Provider, ProviderRequest } from "./port.js";
import { MAX_REPAIR_ISSUES, MAX_REPAIR_PATH, repairFields, repairIssueCodes } from "./repair.js";
import { serializeProviderRequest } from "./serialize.js";

type ConceptCatalog = readonly { readonly id: string }[];

export interface PrivacyOptions {
  /** Set when a vault or a vault-derived local profile is in use. */
  readonly hasVault?: boolean;
  readonly shareProfile?: boolean;
  /** The trusted source pack's concepts. Defaults to the bundled MSA catalog. */
  readonly concepts?: ConceptCatalog;
}

export const privacyOptionsSchema = z.object({
  hasVault: z.boolean().optional(),
  shareProfile: z.boolean().optional(),
  concepts: z.array(z.object({ id: IdSchema })).max(32).optional(),
});

const require = createRequire(import.meta.url);

function conceptIds(concepts?: ConceptCatalog): ReadonlySet<string> {
  // Load only for callers using the default catalog. Importing core or constructing
  // a provider for a topic-only request requires no file access.
  const catalog = concepts ?? (require("../../../../content/packs/msa.v1.json") as SourcePack).concepts;
  return new Set(catalog.map(({ id }) => id));
}

function knowledgeSchema(allowed: ReadonlySet<string>) {
  return OutlineProviderInputSchema.shape.knowledge.refine((items) => items.every(({ conceptId }) => allowed.has(conceptId)));
}

export function projectKnowledge(profile: LearnerProfile, concepts?: ConceptCatalog) {
  const projected = profile.knowledge.map(({ conceptId, mastery }) => ({ conceptId, level: mastery.level }));
  const parsed = knowledgeSchema(conceptIds(concepts)).safeParse(projected);
  if (!parsed.success) throw new ProviderFault("INVALID_PROVIDER_INPUT");
  return parsed.data;
}

export function projectSafeProfile(
  profile: LearnerProfile, concepts?: ConceptCatalog,
): Pick<OutlineProviderInput, "knowledge" | "context"> {
  const knowledge = projectKnowledge(profile, concepts);
  const context = projectContext(profile);
  if (!context) return { knowledge };
  const parsed = ApplicationContextProjectionSchema.safeParse(context);
  if (!parsed.success) throw new ProviderFault("INVALID_PROVIDER_INPUT");
  return { knowledge, context: parsed.data };
}

export function assertLiveProviderConsent({ hasVault, shareProfile }: PrivacyOptions): void {
  if (hasVault && shareProfile !== true) throw new ProviderFault("PROFILE_CONSENT_REQUIRED");
}

// Repair metadata is also outbound data. Only the pipeline's fixed diagnostics
// and field names may accompany a shared profile.
const repairSchema = z.strictObject({
  issues: z.array(z.strictObject({
    code: z.enum(repairIssueCodes),
    path: z.array(z.union([z.int().nonnegative(), z.enum(Object.values(repairFields).flat())])).max(MAX_REPAIR_PATH),
  })).max(MAX_REPAIR_ISSUES),
});

const liveProviders = new WeakSet<Provider>();

export function assertStudyConsent(
  provider: Provider | undefined, kind: "mock" | "codex" | "http", options: PrivacyOptions,
): void {
  if (kind !== "mock" || (provider && liveProviders.has(provider))) assertLiveProviderConsent(options);
}

// Only stage builders can vouch for the origin of free-text topic and pack fields.
// Keep that proof local to the async call, including across provider decorators.
const vaultStage = new AsyncLocalStorage<{ shareProfile: boolean; serialized?: string }>();

export function providerForProjectedStage(
  provider: Provider, kind: "mock" | "codex" | "http", options: PrivacyOptions,
): Provider {
  assertStudyConsent(provider, kind, options);
  if (!options.hasVault) return provider;
  const shareProfile = options.shareProfile === true;
  return {
    generate(request, signal) {
      const serialized = shareProfile ? serializeProviderRequest(request) : undefined;
      return vaultStage.run({ shareProfile, serialized }, () => provider.generate(request, signal));
    },
  };
}

/** Vault callers must pass the projected profile as input, including on repairs. */
export function withPrivacyGate(provider: Provider, options: PrivacyOptions): Provider {
  const parsed = privacyOptionsSchema.safeParse(options);
  if (!parsed.success) throw new ProviderFault("INVALID_PROVIDER_INPUT");
  const policy = parsed.data;
  const requestSchema = policy.hasVault && policy.shareProfile ? z.strictObject({
    stage: z.enum(providerStages),
    promptVersion: z.int().positive(),
    input: z.strictObject({
      knowledge: knowledgeSchema(conceptIds(policy.concepts)),
      context: ApplicationContextProjectionSchema.optional(),
    }),
    repair: repairSchema.optional(),
  }) : undefined;
  const direct: Provider = {
    async generate(request, signal) {
      assertLiveProviderConsent(policy);
      const stage = vaultStage.getStore();
      if (stage) {
        assertLiveProviderConsent({ hasVault: true, shareProfile: stage.shareProfile });
        if (serializeProviderRequest(request) !== stage.serialized) throw new ProviderFault("INVALID_PROVIDER_INPUT");
        // Only the exact request assembled from checked pipeline inputs may leave.
        return provider.generate(JSON.parse(stage.serialized) as ProviderRequest, signal);
      }
      if (!requestSchema) return provider.generate(request, signal);
      const safe = requestSchema.safeParse(request);
      if (!safe.success) throw new ProviderFault("INVALID_PROVIDER_INPUT");
      // Forward the checked copy so a caller cannot mutate the validated input in flight.
      return provider.generate(safe.data, signal);
    },
  };
  liveProviders.add(direct);
  return direct;
}
