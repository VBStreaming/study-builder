import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("release configuration keeps the Electron entrypoint and PTY outside asar", async () => {
  const config = await readFile(new URL("../electron-builder.yml", import.meta.url), "utf8");
  const packageJson = JSON.parse(await readFile(new URL("../package.json", import.meta.url), "utf8"));

  assert.equal(packageJson.main, "dist/electron/main.js");
  assert.match(config, /asar:\s*true/);
  assert.match(config, /asarUnpack:\s*\n\s*- node_modules\/node-pty\/\*\*\/\*/);
  assert.match(config, /output:\s*release/);
});
