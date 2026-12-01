import { canonicalJson } from "../pipeline/canonical-json.js";
import { ProviderFault } from "./port.js";
import type { ProviderRequest } from "./port.js";

export function serializeProviderRequest(request: ProviderRequest): string {
  try {
    // Pick the port's fields explicitly so structural typing cannot widen the prompt.
    const { stage, promptVersion, input, repair } = request;
    return canonicalJson({
      stage, promptVersion, input,
      ...(repair && { repair: { issues: repair.issues.map(({ code, path }) => ({ code, path })) } }),
    });
  } catch {
    throw new ProviderFault("INVALID_PROVIDER_INPUT");
  }
}
