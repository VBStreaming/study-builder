import assert from "node:assert/strict"
import { createRequire } from "node:module"
import { test } from "node:test"

const require = createRequire(import.meta.url)

test("omits provider credentials from a terminal process while retaining safe runtime context", async () => {
  // Given
  const pty = require("node-pty")
  const originalSpawn = pty.spawn
  const originalEnvironment = {
    OPENAI_API_KEY: process.env["OPENAI_API_KEY"],
    GEMINI_API_KEY: process.env["GEMINI_API_KEY"],
    CUSTOM_PROVIDER_SECRET: process.env["CUSTOM_PROVIDER_SECRET"],
    PATH: process.env["PATH"],
    NODE_ENV: process.env["NODE_ENV"],
  }
  const workspace = "/workspace/study-builder"
  let spawnOptions
  process.env["OPENAI_API_KEY"] = "test-openai-provider-credential"
  process.env["GEMINI_API_KEY"] = "test-gemini-provider-credential"
  process.env["CUSTOM_PROVIDER_SECRET"] = "test-custom-provider-credential"
  process.env["PATH"] = "/safe/runtime/path"
  process.env["NODE_ENV"] = "test"
  pty.spawn = (_shell, _args, options) => {
    spawnOptions = options
    return {
      onData() {},
      onExit() {},
      write() {},
      resize() {},
      kill() {},
    }
  }

  try {
    const { TerminalService } = await import("../dist/electron/terminal/terminal-service.js")

    // When
    const opened = new TerminalService({ currentRoot: () => workspace }).open(
      { cols: 80, rows: 24 },
      () => {},
      () => {},
    )

    // Then
    assert.equal(opened.ok, true)
    assert.equal(spawnOptions.cwd, workspace)
    assert.equal(spawnOptions.env["PATH"], "/safe/runtime/path")
    assert.equal(spawnOptions.env["NODE_ENV"], "test")
    assert.equal(spawnOptions.env["OPENAI_API_KEY"], undefined)
    assert.equal(spawnOptions.env["GEMINI_API_KEY"], undefined)
    assert.equal(spawnOptions.env["CUSTOM_PROVIDER_SECRET"], undefined)
  } finally {
    pty.spawn = originalSpawn
    for (const [key, value] of Object.entries(originalEnvironment)) {
      if (value === undefined) delete process.env[key]
      else process.env[key] = value
    }
  }
})
