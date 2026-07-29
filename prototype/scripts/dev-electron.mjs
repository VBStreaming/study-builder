import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const projectRoot = fileURLToPath(new URL("..", import.meta.url));
const electronMain = new URL("../electron/main.mts", import.meta.url);
const electronPreload = new URL("../electron/preload.cts", import.meta.url);

if (!existsSync(electronMain) || !existsSync(electronPreload)) {
  throw new Error(
    "Desktop entry is unavailable. Complete Task 5 before running npm run dev:desktop.",
  );
}

const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const build = spawnSync(npmCommand, ["run", "build:desktop"], {
  cwd: projectRoot,
  stdio: "inherit",
});

if (build.status !== 0) {
  process.exit(build.status ?? 1);
}

const vite = spawn(
  npmCommand,
  ["run", "dev", "--", "--host", "127.0.0.1", "--port", "5173", "--strictPort"],
  { cwd: projectRoot, stdio: "inherit" },
);

await new Promise((resolve, reject) => {
  const deadline = Date.now() + 30_000;
  const probe = () => {
    fetch("http://127.0.0.1:5173")
      .then(() => resolve())
      .catch(() => {
        if (Date.now() >= deadline) {
          reject(new Error("Vite did not start within 30 seconds."));
          return;
        }
        setTimeout(probe, 100);
      });
  };

  probe();
});

const electron = spawn(
  fileURLToPath(new URL("../node_modules/.bin/electron", import.meta.url)),
  [fileURLToPath(new URL("../dist/electron/main.mjs", import.meta.url))],
  {
    cwd: projectRoot,
    env: { ...process.env, ELECTRON_RENDERER_URL: "http://127.0.0.1:5173" },
    stdio: "inherit",
  },
);

const stop = (exitCode) => {
  vite.kill("SIGTERM");
  electron.kill("SIGTERM");
  process.exitCode = exitCode;
};

electron.once("exit", (code) => stop(code ?? 0));
process.once("SIGINT", () => stop(130));
process.once("SIGTERM", () => stop(143));
