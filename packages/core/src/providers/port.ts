import { UnknownConceptError } from "../domain/concept-references.js";

export const providerStages = ["outline", "draft", "assess"] as const;
export type ProviderStage = typeof providerStages[number];

export type JsonValue = null | boolean | number | string
  | readonly JsonValue[] | { readonly [key: string]: JsonValue };

export type RepairIssueCode = "NON_TEXT" | "INVALID_JSON" | "RESPONSE_TOO_LARGE"
  | "INVALID_TYPE" | "INVALID_VALUE" | "OUT_OF_BOUNDS" | "UNRECOGNIZED_FIELD" | "INVALID_SHAPE";

export interface RepairIssue {
  readonly code: RepairIssueCode;
  readonly path: readonly (string | number)[];
}

export interface ProviderRequest<Input extends JsonValue = JsonValue> {
  readonly stage: ProviderStage;
  readonly promptVersion: number;
  /** Caller-owned, already projected, safe JSON for this stage. */
  readonly input: Input;
  readonly repair?: { readonly issues: readonly RepairIssue[] };
}

export interface Provider {
  generate(request: ProviderRequest, signal?: AbortSignal): Promise<string>;
}

const faultCodes = [
  "PROVIDER_AUTH",
  "PROVIDER_ABORTED",
  "PROVIDER_TIMEOUT",
  "PROVIDER_TRANSPORT",
  "INVALID_PROVIDER_INPUT",
  "SOURCE_PACK_REQUIRED",
  "UNSUPPORTED_CLAIM",
] as const;

type ProviderFaultCode = typeof faultCodes[number];
type ProviderStageErrorCode = ProviderFaultCode | "UNKNOWN_CONCEPT_ID" | "INVALID_STAGE_OUTPUT";

/** Expected adapter/domain failure; never attach raw output or a transport cause. */
export class ProviderFault extends Error {
  constructor(readonly code: ProviderFaultCode) {
    super(code);
    this.name = "ProviderFault";
  }
}

export class ProviderStageError extends Error {
  constructor(
    readonly code: ProviderStageErrorCode,
    readonly stage: ProviderStage,
    readonly attempts: number,
  ) {
    super(`${code} (${stage}, attempts=${attempts})`);
    this.name = "ProviderStageError";
  }
}

export function safeProviderFault(error: unknown, fallback: ProviderStageErrorCode): ProviderStageErrorCode {
  if (error instanceof UnknownConceptError) return error.code;
  return error instanceof ProviderFault && faultCodes.includes(error.code) ? error.code : fallback;
}
