// Records the mock fixtures from a running local API, so MockApi serves exactly what
// HttpApi receives. Run the API from a scratch copy of the repo with the offline mock
// provider and only the synthetic vault (fixtures/vault-backend-student):
//   node packages/cli/bin/study-builder.js serve --port 4317   (in the scratch copy)
//   node scripts/sync-fixtures.mjs
// Optional FAULTS=<dir>: a test harness in the scratch copy that fails the next draft call
// when <dir>/timeout-once or <dir>/fatal-once exists; used to record the two failure bodies.
// Answer keys come from one graded attempt per quiz in that scratch copy.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const BASE = process.env.SB_API ?? "http://127.0.0.1:4317";
const FAULTS = process.env.FAULTS;
const dest = resolve(dirname(fileURLToPath(import.meta.url)), "../src/mock/fixtures");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, body) {
  const res = await fetch(BASE + path, body === undefined ? {} : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  return { status: res.status, json: await res.json() };
}
async function api(path, body) {
  const { status, json } = await call(path, body);
  if (status >= 400) throw new Error(`${path}: ${status} ${JSON.stringify(json)}`);
  return json;
}
async function until(id, statuses) {
  for (let i = 0; i < 160; i++) {
    const job = await api(`/api/jobs/${id}`);
    if (statuses.includes(job.status)) return job;
    await sleep(250);
  }
  throw new Error(`${id}: timeout waiting for ${statuses}`);
}

const errors = {};
const keep = ({ status, json }) => { if (json?.error?.code && !errors[json.error.code]) errors[json.error.code] = { status, error: json.error }; };

const DEMOS = [
  { name: "msa-beginner", request: { topic: "msa", level: "beginner" } },
  { name: "msa-backend", request: { topic: "msa", level: "intermediate", vaultPath: "fixtures/vault-backend-student", consent: true } },
];

await mkdir(dest, { recursive: true });
const { packs } = await api("/api/packs");
for (const d of DEMOS) {
  // Same flow as the GUI: outline gate, then publish gate.
  const { id } = await api("/api/jobs", { ...d.request, requireOutlineApproval: true, requirePublishApproval: true });
  const gate1 = await until(id, ["awaiting_outline_approval", "failed"]);
  if (gate1.status !== "awaiting_outline_approval") throw new Error(`${d.name}: ${JSON.stringify(gate1)}`);
  keep(await call(`/api/jobs/${id}/lesson`));
  keep(await call(`/api/jobs/${id}/retry`, {}));
  keep(await call(`/api/jobs/${id}/publish/approve`, {}));
  await api(`/api/jobs/${id}/outline/approve`, {});
  const gate2 = await until(id, ["awaiting_publish_approval", "failed"]);
  if (gate2.status !== "awaiting_publish_approval") throw new Error(`${d.name}: ${JSON.stringify(gate2)}`);
  const draft = await api(`/api/jobs/${id}/draft`);
  await api(`/api/jobs/${id}/publish/approve`, {});
  const job = await until(id, ["done", "failed"]);
  if (job.status !== "done") throw new Error(`${d.name}: ${JSON.stringify(job)}`);
  const outline = await api(`/api/jobs/${id}/outline`);
  const lesson = await api(`/api/jobs/${id}/lesson`);
  const progress = await api(`/api/jobs/${id}/progress`);
  // S10g shape the GUI relies on: intro string, links to real steps, no published-file links or goal lines in reader Markdown.
  const stepIds = new Set(lesson.chapters.flatMap((c) => c.steps.map((s) => s.id)));
  for (const ch of lesson.chapters) {
    if (typeof ch.intro !== "string") throw new Error(`${d.name}: ${ch.id} has no intro`);
    for (const l of ch.links ?? []) if (!stepIds.has(l.stepId) || !ch.intro.includes(`](#step/${l.stepId})`)) throw new Error(`${d.name}: ${ch.id} link ${JSON.stringify(l)}`);
    const reader = [ch.intro, ...ch.steps[0].sections.map((x) => x.markdown)];
    if (reader.some((m) => /\]\(\.\/[^)]*\.md\)/.test(m))) throw new Error(`${d.name}: ${ch.id} has a ./x.md link`);
    if (ch.objectives && ch.steps[0].sections.some((x) => x.markdown.includes("**목표:**"))) throw new Error(`${d.name}: ${ch.id} keeps goal lines`);
    if (ch.objectives && ch.steps[1].items.some((it) => ch.objectives.some((o) => o.id === it.objectiveId && it.question.includes(`목표: ${o.outcome}`)))) throw new Error(`${d.name}: ${ch.id} quiz keeps goal sentences`);
  }
  // MockApi serves the lesson as the draft; check the recorded draft really is the published lesson.
  if (JSON.stringify(draft) !== JSON.stringify(lesson)) throw new Error(`${d.name}: draft differs from lesson`);
  const key = {};
  for (const ch of lesson.chapters) for (const s of ch.steps) {
    if (s.type === "quiz") {
      keep(await call(`/api/jobs/${id}/quiz/${s.quizId}/answers`, { answers: [] }));
      const g = await api(`/api/jobs/${id}/quiz/${s.quizId}/answers`, { answers: s.items.map((it) => ({ itemId: it.id, selectedIndex: 0 })) });
      for (const r of g.results) key[r.itemId] = { correctIndex: r.correctIndex, rationale: r.rationale };
    }
    if (s.type === "exercise") keep(await call(`/api/jobs/${id}/exercises/${s.exerciseId}/run`, { files: [] }));
  }
  keep(await call(`/api/jobs/${id}/quiz/nope/answers`, { answers: [] }));
  keep(await call(`/api/jobs/${id}/exercises/nope/submit`, { files: [{ path: "a.js", content: "" }] }));
  await writeFile(join(dest, `${d.name}.json`), JSON.stringify({ request: d.request, outline, lesson, baseline: progress, key }, null, 1) + "\n");
  console.log(`${d.name}: job ${id}`);
}
keep(await call("/api/jobs/nope"));
keep(await call("/api/jobs", { topic: "" }));
keep(await call("/api/jobs", { topic: "msa", vaultPath: "/not-allowed", consent: true }));
keep(await call("/api/jobs", { topic: "양자역학" }));
if (FAULTS) {
  const { writeFile: touch } = await import("node:fs/promises");
  for (const flag of ["timeout-once", "fatal-once"]) {
    await touch(join(FAULTS, flag), "");
    const { id } = await api("/api/jobs", { topic: "msa", requireOutlineApproval: false });
    const job = await until(id, ["failed", "done"]);
    if (job.status === "failed") errors[job.error.code] = { status: 200, error: job.error, job: { stage: job.stage, progress: job.progress } };
  }
} else {
  // Keep previously recorded failure bodies when the fault harness is not running.
  try { for (const [k, v] of Object.entries(JSON.parse(await readFile(join(dest, "errors.json"), "utf8")))) errors[k] ??= v; } catch { /* first run */ }
}
await writeFile(join(dest, "packs.json"), JSON.stringify(packs, null, 1) + "\n");
await writeFile(join(dest, "errors.json"), JSON.stringify(Object.fromEntries(Object.entries(errors).sort()), null, 1) + "\n");
console.log(`fixtures recorded from ${BASE} -> ${dest}: errors ${Object.keys(errors).join(", ")}`);
