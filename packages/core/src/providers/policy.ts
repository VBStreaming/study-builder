import type { z } from "zod";
import { ProviderStageError, safeProviderFault } from "./port.js";
import type { Provider, ProviderRequest, RepairIssue, RepairIssueCode } from "./port.js";
import { MAX_REPAIR_ISSUES, MAX_REPAIR_PATH } from "./repair.js";

export const MAX_STAGE_RESPONSE_BYTES = 64 * 1024;

interface ProposalPolicy<Output> {
  readonly schema: z.ZodType<Output>;
  /** Static schema paths only. Dynamic provider keys and issue messages never leave the parser. */
  readonly repairFields?: readonly string[];
  /** Wire-valid but domain-rejected proposals are not sent for repair. */
  readonly check?: (proposal: Output) => void;
}

type Parsed<Output> = { value: Output } | { issues: RepairIssue[] };

function repairCode(code: string): RepairIssueCode {
  switch (code) {
    case "invalid_type": return "INVALID_TYPE";
    case "invalid_value": return "INVALID_VALUE";
    case "too_small":
    case "too_big": return "OUT_OF_BOUNDS";
    case "unrecognized_keys": return "UNRECOGNIZED_FIELD";
    default: return "INVALID_SHAPE";
  }
}

function safePath(path: readonly PropertyKey[], allowed: readonly string[]): (string | number)[] {
  const result: (string | number)[] = [];
  for (const part of path.slice(0, MAX_REPAIR_PATH)) {
    if (typeof part === "string" && allowed.includes(part)) result.push(part);
    else if (typeof part === "number" && Number.isSafeInteger(part) && part >= 0) result.push(part);
    else break;
  }
  return result;
}

function parse<Output>(raw: unknown, policy: ProposalPolicy<Output>): Parsed<Output> {
  if (typeof raw !== "string") return { issues: [{ code: "NON_TEXT", path: [] }] };
  if (raw.length > MAX_STAGE_RESPONSE_BYTES || new TextEncoder().encode(raw).length > MAX_STAGE_RESPONSE_BYTES) {
    return { issues: [{ code: "RESPONSE_TOO_LARGE", path: [] }] };
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return { issues: [{ code: "INVALID_JSON", path: [] }] };
  }

  const result = policy.schema.safeParse(json);
  return result.success
    ? { value: result.data }
    : {
      issues: result.error.issues.slice(0, MAX_REPAIR_ISSUES).map((issue) => ({
        code: repairCode(issue.code),
        path: safePath(issue.path, policy.repairFields ?? []),
      })),
    };
}

export async function generateProposal<Output>(
  provider: Provider,
  request: Omit<ProviderRequest, "repair">,
  policy: ProposalPolicy<Output>,
  signal?: AbortSignal,
): Promise<{ value: Output; attempts: number }> {
  const { stage, promptVersion, input } = request;
  const base = { stage, promptVersion, input };
  let issues: RepairIssue[] | undefined;

  for (let attempts = 1; attempts <= 2; attempts++) {
    if (signal?.aborted) throw new ProviderStageError("PROVIDER_ABORTED", stage, attempts - 1);

    let output: unknown;
    try {
      output = await provider.generate(issues ? { ...base, repair: { issues } } : base, signal);
    } catch (error) {
      const code = signal?.aborted ? "PROVIDER_ABORTED" : safeProviderFault(error, "PROVIDER_TRANSPORT");
      throw new ProviderStageError(code, stage, attempts);
    }
    if (signal?.aborted) throw new ProviderStageError("PROVIDER_ABORTED", stage, attempts);

    let parsed: Parsed<Output>;
    try {
      parsed = parse(output, policy);
    } catch {
      // The schema itself failed to execute (not a validation result).
      throw new ProviderStageError("INVALID_STAGE_OUTPUT", stage, attempts);
    }
    if ("value" in parsed) {
      try {
        policy.check?.(parsed.value);
      } catch (error) {
        throw new ProviderStageError(safeProviderFault(error, "INVALID_STAGE_OUTPUT"), stage, attempts);
      }
      return { value: parsed.value, attempts };
    }
    issues = parsed.issues;
  }
  throw new ProviderStageError("INVALID_STAGE_OUTPUT", stage, 2);
}
