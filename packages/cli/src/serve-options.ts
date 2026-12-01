import { constants } from "node:fs";
import { access, stat } from "node:fs/promises";
import { parseArgs } from "node:util";
import {
  createCodexProvider, createHttpProvider, CreateJobRequestSchema, nodeCodexProcessDriver,
  ProviderFault, readHttpProviderEnv,
} from "@study-builder/core";
import type { ConfiguredJobProvider } from "@study-builder/core";

export async function parseServeOptions(
  args: string[], env: Readonly<Record<string, string | undefined>> = process.env,
): Promise<{ port?: number; liveProvider?: ConfiguredJobProvider }> {
  const { values, tokens } = parseArgs({
    args, tokens: true, strict: true, allowPositionals: false,
    options: {
      port: { type: "string" }, provider: { type: "string" },
      model: { type: "string" }, "base-url": { type: "string" },
    },
  });
  const flags = tokens.flatMap((token) => token.kind === "option" ? [token.name] : []);
  if (new Set(flags).size !== flags.length) throw new Error("INVALID_ARGUMENTS");
  if (values.port !== undefined && (!/^\d{1,5}$/u.test(values.port) || Number(values.port) > 65535)) {
    throw new Error("INVALID_ARGUMENTS");
  }
  const port = values.port === undefined ? undefined : Number(values.port);
  const kind = values.provider ?? "mock";
  const model = values.model;
  const baseUrl = values["base-url"];
  if (kind !== "http" && baseUrl !== undefined) throw new Error("INVALID_ARGUMENTS");
  if (kind === "mock") {
    if (model !== undefined) throw new Error("INVALID_ARGUMENTS");
    return { port };
  }
  if (kind !== "codex" && kind !== "http") throw new Error("INVALID_ARGUMENTS");
  if (!model || !CreateJobRequestSchema.shape.model.safeParse(model).success) throw new ProviderFault("INVALID_PROVIDER_INPUT");
  if (kind === "http") {
    const settings = readHttpProviderEnv(env);
    const adapter = createHttpProvider({ model, fetch, apiKey: settings.apiKey, baseUrl: baseUrl ?? settings.baseUrl ?? "" });
    return { port, liveProvider: { kind, model, adapter } };
  }

  // The operator attests to the capabilities of this installed executable and model.
  // The adapter checks the complete manifest before we enable the selection.
  try {
    const config = JSON.parse(env.STUDY_BUILDER_CODEX_CONFIG ?? "");
    if (config?.model !== model) throw new ProviderFault("INVALID_PROVIDER_INPUT");
    const { executable, capabilities } = config;
    const adapter = createCodexProvider({ executable, model, capabilities, driver: nodeCodexProcessDriver });
    if (!(await stat(executable)).isFile()) throw new ProviderFault("INVALID_PROVIDER_INPUT");
    await access(executable, constants.X_OK);
    return { port, liveProvider: { kind, model, adapter } };
  } catch {
    throw new ProviderFault("INVALID_PROVIDER_INPUT");
  }
}
