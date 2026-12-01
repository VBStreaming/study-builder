// Records the mock fixtures from a running local API, so MockApi serves
// exactly what HttpApi receives. Run the API from a scratch copy of the repo with the
// mock provider and only the synthetic vault (fixtures/vault-backend-student):
//   node packages/cli/bin/study-builder.js serve --port 4317   (in the scratch copy)
//   node scripts/sync-fixtures.mjs
// Answer keys come from one graded attempt per quiz in that scratch copy.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.SB_API ?? "http://127.0.0.1:4317";
const dest = resolve(dirname(fileURLToPath(import.meta.url)), "../src/mock/fixtures");

async function api(path, body) {
  const res = await fetch(BASE + path, body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const json = await res.json();
  if (!res.ok) throw new Error(`${path}: ${res.status} ${JSON.stringify(json)}`);
  return json;
}

const DEMOS = [
  { name: "msa-beginner", request: { topic: "msa", level: "beginner" } },
  { name: "msa-backend", request: { topic: "msa", level: "intermediate", vaultPath: "fixtures/vault-backend-student", consent: true } },
];

await rm(dest, { recursive: true, force: true });
await mkdir(dest, { recursive: true });
const { packs } = await api("/api/packs");
await writeFile(join(dest, "packs.json"), JSON.stringify(packs, null, 1) + "\n");
for (const d of DEMOS) {
  const { id } = await api("/api/jobs", { ...d.request, requireOutlineApproval: false });
  let job;
  for (let i = 0; i < 120; i++) {
    job = await api(`/api/jobs/${id}`);
    if (job.status === "done" || job.status === "failed") break;
    await new Promise((r) => setTimeout(r, 250));
  }
  if (job.status !== "done") throw new Error(`${d.name}: ${JSON.stringify(job)}`);
  const outline = await api(`/api/jobs/${id}/outline`);
  const lesson = await api(`/api/jobs/${id}/lesson`);
  const progress = await api(`/api/jobs/${id}/progress`);
  const key = {};
  for (const ch of lesson.chapters) for (const s of ch.steps) {
    if (s.type !== "quiz") continue;
    const g = await api(`/api/jobs/${id}/quiz/${s.quizId}/answers`, { answers: s.items.map((it) => ({ itemId: it.id, selectedIndex: 0 })) });
    for (const r of g.results) key[r.itemId] = { correctIndex: r.correctIndex, rationale: r.rationale };
  }
  await writeFile(join(dest, `${d.name}.json`), JSON.stringify({ request: d.request, outline, lesson, baseline: progress, key }, null, 1) + "\n");
  console.log(`${d.name}: job ${id}`);
}
console.log(`fixtures recorded from ${BASE} -> ${dest}`);
