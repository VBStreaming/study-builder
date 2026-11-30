import { mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { z } from "zod";
import { canonicalJson } from "../pipeline/canonical-json.js";
import { entry, readArtifact } from "../pipeline/stage-files.js";
import { MAX_STAGE_RESPONSE_BYTES } from "./policy.js";
import { ProviderFault, safeProviderFault } from "./port.js";
import type { Provider, ProviderRequest } from "./port.js";
import type { CodexProcessDriver } from "./process-driver.js";

/** Exact TOML assignments passed to exec, using the Codex CLI 0.172.0 config schema. */
export const CODEX_CONFIG_OVERRIDES = Object.freeze([
  "approval_policy=\"never\"",
  "web_search=\"disabled\"",
  "features.shell_tool=false",
  "features.shell_snapshot=false",
  "features.unified_exec=false",
  "features.hooks=false",
  "features.apps=false",
  "features.plugins=false",
  "mcp_servers={}",
  "agents.enabled=false",
  "features.multi_agent_v2=false",
  "features.apply_patch_freeform=false",
  "features.view_image=false",
  "features.image_generation=false",
  "features.code_mode=false",
  "features.tool_search=false",
  "features.sleep_tool=false",
  "tools.update_plan.enabled=false",
  "skills.bundled.enabled=false",
  "skills.include_instructions=false",
]);

const fixedArgs = [
  "--skip-git-repo-check", "--sandbox", "read-only", "--ephemeral",
  "--ignore-user-config", "--ignore-rules", "--strict-config",
] as const;
const requiredFlags = [...fixedArgs.filter((arg) => arg.startsWith("-")), "--model", "--output-last-message", "-c"];

/** Capabilities of the supplied executable and model for this exact invocation. */
export interface CodexCapabilities {
  /** Flags accepted by exec. Only the provider's fixed arguments are emitted. */
  readonly flags: readonly string[];
  readonly sandboxModes: readonly string[];
  readonly approvalPolicies: readonly string[];
  /** Exact TOML assignments the executable can enforce. */
  readonly configOverrides: readonly string[];
  /**
   * Positive assurance that no tools are available and no user/project tools or hooks
   * are loaded. CLI help and the version number alone cannot establish this property.
   */
  readonly noTools: boolean;
}

export interface CodexProviderOptions {
  readonly executable: string;
  readonly model: string;
  readonly driver: CodexProcessDriver;
  readonly capabilities: CodexCapabilities;
  readonly timeoutMs?: number;
}

const optionsSchema = z.strictObject({
  executable: z.string().refine((path) => isAbsolute(path) && !path.includes("\0")),
  model: z.string().min(1).refine((model) => !model.startsWith("-") && !/[\s\x00-\x1f\x7f]/u.test(model)),
  driver: z.custom<CodexProcessDriver>((driver) => typeof driver === "function"),
  capabilities: z.strictObject({
    flags: z.array(z.string()),
    sandboxModes: z.array(z.string()),
    approvalPolicies: z.array(z.string()),
    configOverrides: z.array(z.string()),
    noTools: z.literal(true),
  }),
  timeoutMs: z.int().min(1).max(2 ** 31 - 1).default(60_000),
});

function serializeRequest(request: ProviderRequest): string {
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

async function createTempDirectory(): Promise<string> {
  const base = tmpdir();
  if (!isAbsolute(base)) throw new ProviderFault("INVALID_PROVIDER_INPUT");
  const root = await realpath(base);
  // TMPDIR may point into a checkout or an Obsidian vault, including via a symlink.
  for (let dir = root; ; dir = dirname(dir)) {
    const git = await entry(join(dir, ".git"));
    const checkout = git && (!git.isDirectory() || await entry(join(dir, ".git", "HEAD")));
    if (checkout || await entry(join(dir, ".obsidian"))) {
      throw new ProviderFault("INVALID_PROVIDER_INPUT");
    }
    if (dir === dirname(dir)) break;
  }
  return mkdtemp(join(root, "study-builder-codex-"));
}

function childEnv(cwd: string): Record<string, string> {
  const env: Record<string, string> = { TMPDIR: cwd, TERM: "dumb" };
  for (const key of ["PATH", "HOME", "LANG", "LC_ALL"] as const) {
    const value = process.env[key];
    if (value !== undefined) env[key] = value;
  }
  return env;
}

export function createCodexProvider(options: CodexProviderOptions): Provider {
  const parsed = optionsSchema.safeParse(options);
  if (!parsed.success) throw new ProviderFault("INVALID_PROVIDER_INPUT");
  const { capabilities, driver, executable, model, timeoutMs } = parsed.data;
  if (!requiredFlags.every((flag) => capabilities.flags.includes(flag))
    || !capabilities.sandboxModes.includes("read-only")
    || !capabilities.approvalPolicies.includes("never")
    || !CODEX_CONFIG_OVERRIDES.every((setting) => capabilities.configOverrides.includes(setting))) {
    throw new ProviderFault("INVALID_PROVIDER_INPUT");
  }

  return {
    async generate(request, signal) {
      if (signal?.aborted) throw new ProviderFault("PROVIDER_ABORTED");
      const deadline = performance.now() + timeoutMs;
      const controller = new AbortController();
      const abort = () => controller.abort();
      const timer = setTimeout(abort, timeoutMs);
      signal?.addEventListener("abort", abort, { once: true });
      function checkCancellation() {
        if (signal?.aborted) throw new ProviderFault("PROVIDER_ABORTED");
        if (controller.signal.aborted || performance.now() >= deadline) throw new ProviderFault("PROVIDER_TIMEOUT");
      }

      try {
        const stdin = serializeRequest(request);
        checkCancellation();
        const cwd = await createTempDirectory();
        try {
          checkCancellation();
          const output = join(cwd, "last-message.txt");
          const argv = [
            "exec", ...fixedArgs, "--model", model, "--output-last-message", output,
            ...CODEX_CONFIG_OVERRIDES.flatMap((setting) => ["-c", setting]), "-",
          ];
          // The driver settles after reaping. Racing its promise would remove a live child's cwd.
          const result = await driver({ executable, argv, cwd, env: childEnv(cwd), stdin, timeoutMs }, controller.signal);
          checkCancellation();
          if (result.timedOut) throw new ProviderFault("PROVIDER_TIMEOUT");
          if (result.exitCode !== 0 || result.killed) throw new ProviderFault("PROVIDER_TRANSPORT");
          const bytes = await readArtifact(output, MAX_STAGE_RESPONSE_BYTES);
          if (!bytes) throw new ProviderFault("PROVIDER_TRANSPORT");
          return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
        } finally {
          await rm(cwd, { recursive: true, force: true });
          checkCancellation();
        }
      } catch (error) {
        checkCancellation();
        const code = safeProviderFault(error, "PROVIDER_TRANSPORT");
        throw new ProviderFault(code === "INVALID_STAGE_OUTPUT" ? "PROVIDER_TRANSPORT" : code);
      } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
      }
    },
  };
}
