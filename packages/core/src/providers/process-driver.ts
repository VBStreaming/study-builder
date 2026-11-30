import { spawn } from "node:child_process";
import { ProviderFault } from "./port.js";

export interface CodexSpawnRequest {
  readonly executable: string;
  readonly argv: readonly string[];
  readonly cwd: string;
  readonly env: Readonly<Record<string, string>>;
  readonly stdin: string;
  readonly timeoutMs: number;
}

export interface CodexSpawnResult {
  readonly exitCode: number | null;
  readonly timedOut?: boolean;
  readonly killed?: boolean;
}

/** Honor the signal and timeout, and settle only after any spawned child has been reaped. */
export type CodexProcessDriver = (request: CodexSpawnRequest, signal?: AbortSignal) => Promise<CodexSpawnResult>;

const useProcessGroup = process.platform !== "win32";

function spawnCodex(request: CodexSpawnRequest) {
  try {
    // Node otherwise copies the parent's coverage directory even with an explicit env.
    const env = Object.assign(Object.create(null) as NodeJS.ProcessEnv, { NODE_V8_COVERAGE: undefined }, request.env);
    return spawn(request.executable, request.argv, {
      cwd: request.cwd,
      env: Object.freeze(env),
      detached: useProcessGroup,
      shell: false,
      stdio: ["pipe", "ignore", "ignore"],
    });
  } catch {
    throw new ProviderFault("PROVIDER_TRANSPORT");
  }
}

export const nodeCodexProcessDriver: CodexProcessDriver = async (request, signal) => {
  if (signal?.aborted) throw new ProviderFault("PROVIDER_ABORTED");
  if (!Number.isInteger(request.timeoutMs) || request.timeoutMs < 1 || request.timeoutMs > 2_147_483_647) {
    throw new ProviderFault("INVALID_PROVIDER_INPUT");
  }

  const child = spawnCodex(request);
  const pid = child.pid;
  return new Promise((resolve, reject) => {
    type StopReason = "abort" | "timeout" | "transport";
    let stopped: StopReason | undefined;

    function stop(reason: StopReason): void {
      if (stopped) return;
      stopped = reason;
      // After exit, a PID can be recycled while Node is still closing the pipes.
      if (pid === undefined || child.exitCode !== null || child.signalCode !== null) return;
      try {
        if (useProcessGroup && pid > 1) process.kill(-pid, "SIGKILL");
        else child.kill("SIGKILL");
      } catch {
        stopped = "transport";
      }
    }

    const abort = () => stop("abort");
    const deadline = setTimeout(() => stop("timeout"), request.timeoutMs);
    signal?.addEventListener("abort", abort, { once: true });

    child.on("error", () => { stopped ??= "transport"; });
    child.stdin.on("error", () => stop("transport"));
    // close follows exit (or a spawn error) and closure of the child's stdio.
    child.once("close", (exitCode, exitSignal) => {
      clearTimeout(deadline);
      signal?.removeEventListener("abort", abort);
      if (stopped === "transport") reject(new ProviderFault("PROVIDER_TRANSPORT"));
      else if (stopped === "timeout") resolve({ exitCode, timedOut: true, killed: true });
      else if (stopped === "abort" || exitSignal) resolve({ exitCode, killed: true });
      else resolve({ exitCode });
    });

    try {
      child.stdin.end(request.stdin, "utf8");
    } catch {
      stop("transport");
    }
  });
};
