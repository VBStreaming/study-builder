// Test-only local API for the GUI e2e: the stock server (packages/cli startLocalApi) with the
// offline mock provider, plus file-flag fault injection so the failure screens can be reached
// without any network or live provider. Run from a built scratch copy of the repo:
//   node apps/web/scripts/fault-api.mjs            (FAULTS=/tmp/sb-fault by default)
// `touch $FAULTS/timeout-once` → the next draft call throws PROVIDER_TIMEOUT (retryable);
// `touch $FAULTS/fatal-once`   → the next draft call throws UNSUPPORTED_CLAIM (not retryable).
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createJobService, createMockProvider, ProviderFault } from "@study-builder/core";
import { startLocalApi } from "../../../packages/cli/dist/local-api.js";

const FAULTS = process.env.FAULTS ?? "/tmp/sb-fault";
mkdirSync(FAULTS, { recursive: true });
const mock = createMockProvider();
const take = (name) => { const p = `${FAULTS}/${name}`; if (!existsSync(p)) return false; rmSync(p); return true; };
const provider = {
  async generate(req, signal) {
    if (req.stage === "draft" && take("timeout-once")) throw new ProviderFault("PROVIDER_TIMEOUT");
    if (req.stage === "draft" && take("fatal-once")) throw new ProviderFault("UNSUPPORTED_CLAIM");
    return mock.generate(req, signal);
  },
};
const root = fileURLToPath(new URL("../../../out/local-api-jobs", import.meta.url));
await startLocalApi({ port: Number(process.env.PORT ?? 4317), service: createJobService({ root, provider }) });
console.log(`fault-api on 127.0.0.1:${process.env.PORT ?? 4317}, flags in ${FAULTS}`);
