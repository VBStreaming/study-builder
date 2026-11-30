import { createHash } from "node:crypto";
import {
  cp, link, mkdir, mkdtemp, readFile, readdir, readlink, realpath, rm, symlink, writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { prepareStudyInput, scanVault } from "@study-builder/core";

const fixture = fileURLToPath(new URL("../fixtures/vault-backend-student/", import.meta.url));
const inbox = "00-Inbox/Plan a review.md";
const project = "10-Projects/Loan Lab.md";
const area = "20-Areas/Service Notes.md";
const http = "30-Knowledge/HTTP Review.md";
const patterns = "30-Knowledge/Patterns/Overview.md";
const protocols = "30-Knowledge/Protocols/Overview.md";
const accepted = [inbox, project, area, http, patterns, protocols];
const fetchTrap = vi.fn(() => { throw new Error("unexpected network"); });
let sandbox: string;
let vault: string;

async function snapshot(root: string) {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const values = await Promise.all(entries.map(async (entry) => {
    const path = join(entry.parentPath, entry.name);
    const key = relative(root, path).split(sep).join("/");
    if (entry.isSymbolicLink()) return [key, "symlink", await readlink(path)];
    if (entry.isDirectory()) return [key, "directory"];
    if (!entry.isFile()) throw new Error("unexpected synthetic fixture entry type");
    return [key, "file", createHash("sha256").update(await readFile(path)).digest("hex")];
  }));
  return values.sort(([left], [right]) => left < right ? -1 : left === right ? 0 : 1);
}

async function write(path: string, text: string | Uint8Array) {
  const file = join(vault, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, text);
}

async function scan(path = vault) {
  return scanVault(path, (await prepareStudyInput({ topic: "MSA" })).pack);
}

beforeEach(async () => {
  sandbox = await mkdtemp(join(await realpath(tmpdir()), "study-builder-vault-"));
  vault = join(sandbox, "vault");
  await mkdir(vault);
  vi.stubGlobal("fetch", fetchTrap);
});

afterEach(async () => {
  try {
    expect(fetchTrap).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
    fetchTrap.mockClear();
    await rm(sandbox, { recursive: true, force: true });
  }
});

describe.skipIf(process.platform !== "linux")("synthetic PARA vault index", () => {
  it("indexes sorted notes, local tags and aliases without changing or excerpting the fixture", async () => {
    await cp(fixture, vault, { recursive: true });
    const before = await snapshot(vault);

    const result = await scan();
    expect(result.schemaVersion).toBe(1);
    expect(result.notes.map(({ notePath }) => notePath)).toEqual(accepted);
    expect(result.notes.find(({ notePath }) => notePath === project)).toMatchObject({
      type: "project",
      status: "active",
      tags: expect.arrayContaining(["spring", "java", "homelab", "loan-service"]),
      aliases: expect.arrayContaining(["Loan Service", "대출 실습"]),
    });
    expect(result.notes.find(({ notePath }) => notePath === http)).toMatchObject({
      tags: expect.arrayContaining(["rest", "protocol"]),
      aliases: expect.arrayContaining(["REST API", "HTTP 초안"]),
    });
    expect(result.notes.find(({ notePath }) => notePath === area)).toMatchObject({
      tags: expect.arrayContaining(["data-boundary", "design"]),
    });
    const serialized = JSON.stringify(result);
    for (const hidden of ["fixture-local-plain-prose", "fixture-invalid-metadata-marker", "fenced-decoy", vault]) {
      expect(serialized).not.toContain(hidden);
    }
    expect(result.skipped.malformed).toBe(1);
    expect(result.skipped.excluded).toBeGreaterThanOrEqual(5);
    expect(result.truncated).toBe(false);
    expect(await scan()).toEqual(result);
    expect(await snapshot(vault)).toEqual(before);
  });

  it("resolves aliases and relative/qualified links with headings, but keeps uncertain links opaque", async () => {
    await cp(fixture, vault, { recursive: true });
    const result = await scan();
    expect(result.links.filter(({ from }) => from === project)).toEqual([
      expect.objectContaining({ from: project, to: http, status: "resolved", heading: "Explanation" }),
    ]);
    expect(result.links).toEqual(expect.arrayContaining([
      expect.objectContaining({ from: inbox, to: area, status: "resolved", heading: "Explanation" }),
      expect.objectContaining({ from: inbox, to: http, status: "resolved" }),
      expect.objectContaining({ from: inbox, to: patterns, status: "resolved" }),
      expect.objectContaining({ from: patterns, to: http, status: "resolved" }),
      expect.objectContaining({ from: protocols, to: http, status: "resolved", heading: "Explanation" }),
    ]));
    expect(result.links.filter(({ from, status }) => from === inbox && status !== "resolved"))
      .toEqual(expect.arrayContaining([
        { from: inbox, status: "ambiguous" },
        { from: inbox, status: "unresolved" },
      ]));
    expect(result.links.filter(({ from, status }) => from === inbox && status === "unresolved")).toHaveLength(2);
    const serialized = JSON.stringify(result.links);
    for (const text of ["my protocol review", "missing-fixture-target", "Unused Example"]) {
      expect(serialized).not.toContain(text);
    }
  });

  it("emits only appropriate concept signals for a future profile adapter", async () => {
    await cp(fixture, vault, { recursive: true });
    const { notes } = await scan();
    const signals = (path: string, id: string) => notes.find(({ notePath }) => notePath === path)
      ?.concepts.find(({ conceptId }) => conceptId === id)?.signals;

    expect(signals(project, "rest")).toEqual(expect.arrayContaining(["link", "implementation"]));
    expect(signals(http, "rest")).toEqual(expect.arrayContaining(["tag", "explanation"]));
    expect(signals(area, "data-boundary")).toEqual(expect.arrayContaining(["tag", "explanation"]));
    expect(signals(project, "data-boundary")).toBeUndefined();
    const concepts = notes.flatMap(({ concepts }) => concepts.map(({ conceptId }) => conceptId));
    expect(concepts).not.toContain("shared-database");
    expect(concepts).not.toContain("db-access-control");
  });
});

describe.skipIf(process.platform !== "linux")("read-only vault boundaries", () => {
  it("excludes archived and template notes flagged in metadata even outside excluded directories", async () => {
    const publicPath = "10-Projects/Current.md";
    await write(publicPath, "# Current\n[[Old Project]] [[Example Draft]]\n");
    await write("10-Projects/Old Project.md", "---\ntype: project\nstatus: archived\n---\n#rest synthetic-archived\n");
    await write("10-Projects/Example Draft.md", "---\ntype: template\n---\n#rest synthetic-template\n");
    const before = await snapshot(vault);

    const result = await scan();
    expect(result.notes.map(({ notePath }) => notePath)).toEqual([publicPath]);
    expect(result.skipped.excluded).toBe(2);
    expect(result.links).toEqual([
      { from: publicPath, status: "unresolved" },
      { from: publicPath, status: "unresolved" },
    ]);
    expect(await snapshot(vault)).toEqual(before);
  });

  it("indexes neither privacy-marked notes nor credential-named files", async () => {
    const publicPath = "30-Knowledge/Visible.md";
    await write(publicPath, "# Visible\n[[Flagged Header]] [[Flagged Payload]] [[Credentials]]\n");
    await write("30-Knowledge/Flagged Header.md", "---\ntags: [private]\n---\n#rest hidden-frontmatter-fixture\n");
    await write("30-Knowledge/Body Marker.md", "#sensitive #rest hidden-body-fixture\n");
    await write("30-Knowledge/Flagged Payload.md", "#rest\nAPI_KEY=synthetic-fake-marker-only\n");
    const deniedNames = [
      "Credentials", "Tokens", "API Credentials", "clientSecret", "SSH Keys", "API_KEY", "비밀번호 목록", "인증정보",
    ];
    for (const name of deniedNames) {
      await write(`30-Knowledge/${name}.md`, "#rest excluded-by-filename-fixture\n");
    }
    const before = await snapshot(vault);

    const result = await scan();
    expect(result.notes.map(({ notePath }) => notePath)).toEqual([publicPath]);
    expect(result.skipped.private).toBe(3);
    expect(result.skipped.excluded).toBe(deniedNames.length);
    expect(result.links).toHaveLength(3);
    for (const edge of result.links) expect(edge).toEqual({ from: publicPath, status: "unresolved" });
    expect(JSON.stringify(result)).not.toMatch(/Flagged|Credentials|synthetic-fake-marker-only|excluded-by-filename-fixture/);
    expect(await snapshot(vault)).toEqual(before);
  });

  it("never follows symlinked Markdown/trees or indexes hard-linked files", async () => {
    const outsiders = join(sandbox, "outside");
    await mkdir(outsiders);
    const outsider = join(outsiders, "Outsider.md");
    await writeFile(outsider, "#rest synthetic-outside-canary\n");
    await write("10-Projects/Visible.md", "# Visible\n[[../../outside/Outsider]]\n");
    await write("10-Projects/.hidden/Hidden.md", "#rest synthetic-hidden-canary\n");
    await write("Not-PARA/Other.md", "#rest other-root-canary\n");
    await write("10-Projects/Plain.txt", "#rest non-markdown-canary\n");
    await symlink(outsiders, join(vault, "10-Projects", "Linked Dir"), "dir");
    await symlink(outsider, join(vault, "10-Projects", "Linked File.md"));
    await link(outsider, join(vault, "10-Projects", "Hard File.md"));
    const before = await snapshot(sandbox);

    const result = await scan();
    expect(result.notes.map(({ notePath }) => notePath)).toEqual(["10-Projects/Visible.md"]);
    expect(result.links).toEqual([{ from: "10-Projects/Visible.md", status: "unresolved" }]);
    expect(result.skipped.unsafe).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(result)).not.toMatch(/canary|Linked Dir|Linked File|Hard File|Outsider/);
    expect(await snapshot(sandbox)).toEqual(before);
  });

  it("rejects a symlinked root or ancestor with no path-bearing error and no writes", async () => {
    await write("30-Knowledge/Visible.md", "# Visible\n");
    const linked = join(sandbox, "synthetic-alias");
    const parentAlias = join(sandbox, "synthetic-parent");
    await symlink(vault, linked, "dir");
    // Link a distinct directory that contains a vault so snapshotting never recurses through a symlink.
    const actualParent = join(sandbox, "actual-parent");
    await mkdir(actualParent);
    await mkdir(join(actualParent, "nested-vault"));
    await symlink(actualParent, parentAlias, "dir");
    const before = await snapshot(sandbox);

    for (const path of [linked, join(parentAlias, "nested-vault")]) {
      await expect(scan(path)).rejects.toMatchObject({
        code: "INVALID_VAULT_ROOT",
        message: "INVALID_VAULT_ROOT",
      });
    }
    expect(await snapshot(sandbox)).toEqual(before);
  });

  it("normalizes relative paths to NFC and excludes oversized and undecodable notes", async () => {
    const decomposed = "30-Knowledge/Cafe\u0301.md";
    await write(decomposed, "# Café\n");
    await write("30-Knowledge/Oversized.md", "#rest " + "x".repeat(64 * 1024));
    await write("30-Knowledge/Ill formed.md", Uint8Array.from([0xc3, 0x28]));
    const before = await snapshot(vault);

    const result = await scan();
    expect(result.notes.map(({ notePath }) => notePath)).toEqual(["30-Knowledge/Café.md"]);
    expect(result.skipped).toMatchObject({ oversized: 1, invalidEncoding: 1 });
    expect(await snapshot(vault)).toEqual(before);
  });

  it("does not collapse distinct files to one canonical evidence path on normalization collision", async () => {
    await write("30-Knowledge/Cafe\u0301.md", "# First valid note\n");
    await write("30-Knowledge/Café.md", "# Second valid note\n");
    const before = await snapshot(vault);
    const result = await scan();
    expect(result.notes).toEqual([]);
    expect(result.skipped.collision).toBeGreaterThan(0);
    expect(await snapshot(vault)).toEqual(before);
  });

  it("reports truncation and returns the same bounded order under reversed creation order", async () => {
    const names = Array.from({ length: 205 }, (_, index) =>
      `30-Knowledge/Note ${String(index).padStart(3, "0")}.md`);
    for (const name of [...names].reverse()) await write(name, "# Bounded fixture note\n");
    const before = await snapshot(vault);
    const first = await scan();
    expect(first.truncated).toBe(true);
    expect(first.notes.map(({ notePath }) => notePath)).toEqual(names.slice(0, 200));
    expect(await snapshot(vault)).toEqual(before);

    vault = join(sandbox, "vault-in-forward-order");
    for (const name of names) await write(name, "# Bounded fixture note\n");
    expect(await scan()).toEqual(first);
  });
});

it.skipIf(process.platform === "linux")("fails closed without a supported vault traversal boundary", async () => {
  await write("30-Knowledge/Visible.md", "# Visible\n");
  const before = await snapshot(vault);
  await expect(scan()).rejects.toMatchObject({ code: "VAULT_SCAN_UNAVAILABLE", message: "VAULT_SCAN_UNAVAILABLE" });
  expect(await snapshot(vault)).toEqual(before);
});
