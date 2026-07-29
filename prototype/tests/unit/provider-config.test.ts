import { mkdtemp, readFile, readdir } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import {
  normalizeProviderBaseUrl,
  ProviderConfigStore,
} from "../../electron/provider/provider-config.js"
import { SecretVault } from "../../electron/provider/secret-vault.js"

const SECRET = "unit-secret-42"

function fakeEncryption(available = true) {
  return {
    isEncryptionAvailable: () => available,
    encryptString: (value: string) => Buffer.from(`sealed:${value}`, "utf8"),
    decryptString: (value: Buffer) => {
      const encrypted = value.toString("utf8")
      if (!encrypted.startsWith("sealed:")) throw new Error("corrupt")
      return encrypted.slice("sealed:".length)
    },
  }
}

async function fixture(available = true) {
  const root = await mkdtemp(join(tmpdir(), "study-builder-provider-"))
  const vault = new SecretVault({ directory: root, encryption: fakeEncryption(available) })
  return { root, vault, store: new ProviderConfigStore({ directory: root, vault }) }
}

describe("normalizeProviderBaseUrl", () => {
  it.each([
    ["https://example.test", "https://example.test/v1"],
    ["https://example.test/", "https://example.test/v1"],
    ["https://example.test/v1/", "https://example.test/v1"],
    ["http://127.0.0.1:8765/api", "http://127.0.0.1:8765/api/v1"],
    ["http://localhost:8765/v1/v1", "http://localhost:8765/v1"],
  ])("normalizes exactly one v1 when endpoint is safe", (input, expected) => {
    // Given a safe provider endpoint
    // When it is normalized
    // Then exactly one v1 suffix remains
    expect(normalizeProviderBaseUrl(input)).toBe(expected)
  })

  it.each([
    "http://example.test",
    "file:///tmp/provider",
    "https://user:pass@example.test",
    "https://example.test?token=value",
    "https://example.test/#fragment",
  ])("rejects unsafe endpoint %s", (input) => {
    // Given an unsafe provider endpoint
    // When it is normalized
    // Then the trust boundary rejects it
    expect(() => normalizeProviderBaseUrl(input)).toThrow()
  })
})

describe("ProviderConfigStore", () => {
  it("adds edits defaults clears and deletes redacted profiles", async () => {
    // Given an empty encrypted provider store
    const { store } = await fixture()

    // When a profile is saved and edited
    const saved = await store.save({
      name: "로컬 모델",
      type: "openai-compatible",
      baseUrl: "http://127.0.0.1:8765",
      model: "model-a",
      apiKey: SECRET,
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    await store.save({
      id: saved.id,
      name: "로컬 모델 수정",
      type: "openai-compatible",
      baseUrl: "http://127.0.0.1:8765/v1",
      model: "model-b",
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    await store.setDefault(saved.id)

    // Then only masked metadata is listed and lifecycle actions work
    expect(await store.list()).toEqual([
      {
        id: saved.id,
        name: "로컬 모델 수정",
        type: "openai-compatible",
        baseUrl: "http://127.0.0.1:8765/v1",
        model: "model-b",
        hasKey: true,
        maskedKey: "••••••••",
        isDefault: true,
      },
    ])
    expect(await store.getKey(saved.id)).toBe(SECRET)
    await store.clearKey(saved.id)
    expect((await store.list())[0]?.hasKey).toBe(false)
    await store.remove(saved.id)
    expect(await store.list()).toEqual([])
  })

  it("keeps encrypted blobs separate from versioned redacted metadata", async () => {
    // Given a profile with a persistent key
    const { root, store } = await fixture()

    // When it is saved
    const saved = await store.save({
      name: "보안 프로필",
      type: "openai-compatible",
      baseUrl: "https://example.test",
      model: "model",
      apiKey: SECRET,
      persistKey: true,
      sessionOnlyConfirmed: false,
    })

    // Then JSON is versioned and contains neither raw nor encrypted key bytes
    const metadata = await readFile(join(root, "provider-profiles.json"), "utf8")
    expect(JSON.parse(metadata).schemaVersion).toBe(1)
    expect(metadata).not.toContain(SECRET)
    expect(metadata).not.toContain("sealed:")
    expect(await readFile(join(root, `provider-${saved.id}.key`), "utf8")).not.toBe(SECRET)
  })

  it("requires confirmation and never writes a key when encryption is unavailable", async () => {
    // Given safeStorage is unavailable
    const { root, store } = await fixture(false)

    // When persistent or unconfirmed session storage is requested
    // Then both are rejected
    const input = {
      name: "세션 모델",
      type: "openai-compatible" as const,
      baseUrl: "http://localhost:8765",
      model: "model",
      apiKey: SECRET,
    }
    await expect(
      store.save({ ...input, persistKey: true, sessionOnlyConfirmed: false }),
    ).rejects.toMatchObject({ code: "UNAVAILABLE" })
    await expect(
      store.save({ ...input, persistKey: false, sessionOnlyConfirmed: false }),
    ).rejects.toMatchObject({ code: "INVALID_INPUT" })

    // When explicit session-only confirmation is supplied
    const saved = await store.save({
      ...input,
      persistKey: false,
      sessionOnlyConfirmed: true,
    })

    // Then the key exists only in memory
    expect(await store.getKey(saved.id)).toBe(SECRET)
    expect((await readdir(root)).filter((name) => name.endsWith(".key"))).toEqual([])
    expect(await readFile(join(root, "provider-profiles.json"), "utf8")).not.toContain(SECRET)
  })

  it("fails safely when an encrypted key blob is missing or corrupt", async () => {
    // Given profiles referencing unusable encrypted blobs
    const missing = await fixture()
    const saved = await missing.store.save({
      name: "누락",
      type: "openai-compatible",
      baseUrl: "https://example.test",
      model: "model",
      apiKey: SECRET,
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    await missing.vault.clear(saved.id)

    // When the key is requested
    // Then no secret-like detail escapes
    await expect(missing.store.getKey(saved.id)).rejects.toMatchObject({
      code: "NOT_FOUND",
    })

    const corrupt = await fixture()
    const corruptSaved = await corrupt.store.save({
      name: "손상",
      type: "openai-compatible",
      baseUrl: "https://example.test",
      model: "model",
      apiKey: SECRET,
      persistKey: true,
      sessionOnlyConfirmed: false,
    })
    await import("node:fs/promises").then(({ writeFile }) =>
      writeFile(join(corrupt.root, `provider-${corruptSaved.id}.key`), "corrupt"),
    )
    await expect(corrupt.store.getKey(corruptSaved.id)).rejects.toMatchObject({
      code: "PROVIDER_ERROR",
    })
  })
})
