// Click-through check of the GUI against MockApi (default) or the real local API (E2E_API=http),
// plus the review screenshots. Usage: npm run dev, then npm run e2e
//   BASE=http://127.0.0.1:5173  SHOTS=<dir>  CHROME=/usr/bin/google-chrome  E2E_API=mock|http
//   FAULTS=<dir>  (http only) fault-flag dir of the scratch-copy test harness: <dir>/timeout-once
//                 and <dir>/fatal-once make the next draft call fail (retryable / not retryable).
import { chromium } from "playwright-core";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";

const BASE = process.env.BASE ?? "http://127.0.0.1:5173";
const API = process.env.E2E_API ?? "mock";
const FAULTS = process.env.FAULTS;
const SHOTS = process.env.SHOTS ?? new URL(`../e2e-out/${API}/`, import.meta.url).pathname;
await mkdir(SHOTS, { recursive: true });
if (API === "http") assert.ok(FAULTS, "FAULTS=<dir> is required for the failure scenarios against the real API");

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const errors = [];
const calls = [];
const log = (...a) => console.log("•", ...a);

// 4xx the GUI is expected to see: 409 NOT_READY while it polls outline/lesson during generation.
const expected4xx = (method, path, st) => st === 409 && method === "GET" && /\/api\/jobs\/[^/]+\/(outline|lesson)$/.test(path);

async function newPage(viewport, touch) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: touch, isMobile: false, locale: "ko-KR", timezoneId: "Asia/Seoul" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => {
    if (m.type() !== "error" || /Failed to load resource: the server responded with a status of 409/.test(m.text())) return;
    // The matching unknown-topic response is checked below, including its error body.
    if (m.location().url.endsWith("/api/jobs") && /Failed to load resource: the server responded with a status of 400/.test(m.text())) return;
    errors.push(`console: ${m.text()}`);
  });
  page.on("response", (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith("/api/")) return;
    const m = r.request().method();
    let body = null;
    try { body = r.request().postDataJSON(); } catch { /* none */ }
    calls.push({ m, path: u.pathname, st: r.status(), body });
    const missingPack = r.status() === 400 && m === "POST" && u.pathname === "/api/jobs" && body?.topic === "양자역학";
    if (r.status() >= 400 && !missingPack && !expected4xx(m, u.pathname, r.status())) errors.push(`http ${r.status()} ${m} ${u.pathname}`);
  });
  return page;
}
const shot = async (page, name) => { await page.waitForTimeout(300); await page.screenshot({ path: `${SHOTS}/${name}.png` }); log("shot", name); };
const url = (hash) => `${BASE}/?api=${API}#${hash}`;
const idFromUrl = (page) => decodeURIComponent(page.url().split("/").pop());
const posted = (path) => calls.filter((c) => c.m === "POST" && c.path === path);

async function tapTargets(page) {
  return page.$$eval("button, .btn, .library-row, .qz-opt, .level, .check, .icon-btn, .ide-file, a.tree-step, .tree-tool, .tree-ch-head, .fold > summary, .console-tab", (els) =>
    els.filter((e) => e.offsetParent !== null && !e.closest(".prose")).map((e) => {
      const r = e.getBoundingClientRect();
      return { t: (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 24), h: Math.round(r.height), w: Math.round(r.width) };
    }).filter((x) => x.h < 44 || x.w < 44));
}
const assertTaps = async (page, where) => { const s = await tapTargets(page); assert.deepEqual(s, [], `tap targets < 44px on ${where}: ${JSON.stringify(s)}`); };

async function waitStep(page, type) {
  await page.waitForURL(/#\/learn\/[^/]+\/.+/, { timeout: 30000 });
  const id = idFromUrl(page);
  await page.locator(`.learn[data-step="${id}"] :is(.r-title, .p-problem)`).first().waitFor({ timeout: 30000 });
  if (type) assert.ok(id.endsWith(`/${type}`), `expected ${type} step, got ${id}`);
  return id;
}
async function next(page) {
  const before = page.url();
  await page.locator(".lhead .btn-primary").click();
  await page.waitForURL((u) => u.href !== before);
}

/** fail: "none" | "retryable" | "fatal" (mock: the 실패 switch; http: a harness fault flag). */
async function createBook(page, { topic = "MSA", vault = true, fail = "none" } = {}) {
  await page.goto(url("/"));
  if (topic === "MSA") await page.getByRole("button", { name: "MSA", exact: true }).click();
  else await page.fill("input[name=topic]", topic);
  if (vault) {
    await page.locator(".level", { hasText: "기초" }).click();
    await page.getByText("Obsidian 볼트").click();
    await page.fill("input[name=vaultPath]", "fixtures/vault-backend-student");
    assert.equal(await page.getByRole("button", { name: /생성/ }).isDisabled(), true, "consent required");
    await page.locator("input[name=consent]").check();
  }
  if (API === "mock") await page.locator(`.sim-seg [data-fail="${fail}"]`).click();
  else if (fail !== "none") await writeFile(`${FAULTS}/${fail === "retryable" ? "timeout-once" : "fatal-once"}`, "");
  await page.getByRole("button", { name: /생성/ }).click();
  await page.waitForURL(/#\/jobs\//);
  const id = idFromUrl(page);
  const create = API === "http"
    ? calls.filter((c) => c.m === "POST" && c.path === "/api/jobs").pop()?.body
    : await page.evaluate((jid) => JSON.parse(localStorage.getItem("sb.mock.jobs.v5") ?? "[]").find((j) => j.id === jid), id);
  assert.equal(create?.requireOutlineApproval, true, "requireOutlineApproval sent");
  assert.equal(create?.requirePublishApproval, true, "requirePublishApproval sent");
  return id;
}

/** awaiting_outline_approval → 목차 승인 screen → POST /outline/approve */
async function approveOutline(page, jobId, shotName) {
  await page.waitForURL(/#\/approve\//, { timeout: 30000 });
  await page.locator('.outline[data-status="awaiting_outline_approval"] .ol-chapter').first().waitFor({ timeout: 30000 });
  assert.equal(await page.getByRole("button", { name: "승인" }).count(), 1, "not approved yet");
  assert.ok(await page.locator(".ol-sections li").count() >= 4, "sections listed");
  if (shotName) { await shot(page, shotName); await assertTaps(page, shotName); }
  await page.getByRole("button", { name: "승인" }).click();
  await page.waitForURL(/#\/jobs\//);
  if (API === "http") assert.equal(posted(`/api/jobs/${jobId}/outline/approve`).at(-1)?.st, 200, "outline approve POST");
}
/** awaiting_publish_approval → 발행 전 검토 screen → POST /publish/approve → lesson */
async function approvePublish(page, jobId, shotName) {
  await page.waitForURL(/#\/review\//, { timeout: 30000 });
  await page.locator('.outline[data-gate="publish"][data-status="awaiting_publish_approval"] .ol-chapter').first().waitFor({ timeout: 30000 });
  if (shotName) {
    await page.locator(".ol-evidence summary").first().click();
    await shot(page, shotName);
    await assertTaps(page, shotName);
  }
  await page.getByRole("button", { name: "발행" }).click();
  await waitStep(page, "content");
  if (API === "http") assert.equal(posted(`/api/jobs/${jobId}/publish/approve`).at(-1)?.st, 200, "publish approve POST");
}

async function scenario(name, viewport, touch) {
  const page = await newPage(viewport, touch);
  await page.goto(url("/"));
  await page.evaluate(() => localStorage.clear());

  /* 목차 승인 → 생성 → 발행 전 검토 → 레슨 */
  const jobId = await createBook(page);
  await approveOutline(page, jobId, `${name}-2-outline-approval`);
  await page.locator(".job .stage.is-done").first().waitFor();
  await approvePublish(page, jobId, `${name}-3-publish-review`);

  /* lesson: /lesson sections[] with mastery, evidence, references; known sections folded */
  assert.ok(await page.locator(".fold-known[data-mastery=known]").count() >= 1, "known section folded");
  assert.ok(await page.locator(".r-section .r-sec-chip .chip").count() >= 1, "section mastery chip");
  assert.ok(await page.locator(".r-refs").count() >= 1, "section references");
  const sec = page.locator(".r-section").filter({ has: page.locator(".r-evidence") }).first();
  await sec.locator(".r-evidence summary").click();
  await sec.locator(".r-refs summary").click();
  await sec.scrollIntoViewIfNeeded();
  await shot(page, `${name}-4-lesson-sections`);
  await assertTaps(page, `${name} content`);
  await next(page);

  /* quiz: one submission with every item = one stored attempt; history from GET /quiz-attempts */
  await waitStep(page, "quiz");
  assert.equal(await page.locator(".lhead .btn-primary").isDisabled(), true, "next locked before quiz submit");
  const items = page.locator(".qz");
  const n = await items.count();
  assert.ok(n >= 2);
  // first item right (index 0 in the synthetic set), the rest wrong -> mixed mastery
  for (let i = 0; i < n; i++) await items.nth(i).locator(".qz-opt").nth(i === 0 ? 0 : 1).click();
  await page.getByRole("button", { name: "제출" }).click();
  await page.locator(".qz-score").waitFor();
  assert.match(await page.locator(".qz-score").innerText(), new RegExp(`1/${n}`));
  assert.ok(await page.locator(".qz-mastery li").count() >= 1, "mastery returned");
  assert.equal(await page.locator(".qz-opt.is-correct").count(), n, "correct option shown per item");
  await page.locator(".qz-history li").first().waitFor();
  assert.equal(await page.locator(".qz-history li").count(), 1, "one attempt in history");
  assert.equal(await page.locator(".lhead .btn-primary").isDisabled(), false, "next unlocked after submit");
  // second attempt, all right
  await page.getByRole("button", { name: "다시 풀기" }).click();
  for (let i = 0; i < n; i++) await items.nth(i).locator(".qz-opt").nth(0).click();
  await page.getByRole("button", { name: "제출" }).click();
  await page.locator(".qz-history li:nth-child(2)").waitFor();
  assert.match(await page.locator(".qz-score").innerText(), new RegExp(`${n}/${n}`));
  // the gate and the history survive a reload without any browser-side grade
  await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("sb.progress")).forEach((k) => localStorage.removeItem(k)));
  await page.reload();
  await waitStep(page, "quiz");
  await page.locator(".qz-history li:nth-child(2)").waitFor();
  assert.equal(await page.locator(".lhead .btn-primary").isDisabled(), false, "gate from server history");
  if (API === "http") {
    const posts = calls.filter((c) => c.m === "POST" && c.path.startsWith(`/api/jobs/${jobId}/quiz/`) && c.path.endsWith("/answers"));
    assert.equal(posts.length, 2, "two answers POSTs");
    assert.ok(posts.every((p) => p.st === 200 && p.body.answers.length === n), "whole quiz per POST");
    assert.ok(calls.some((c) => c.m === "GET" && c.path === `/api/jobs/${jobId}/quiz-attempts` && c.st === 200), "quiz-attempts read");
  }
  await page.locator(".qz-history").scrollIntoViewIfNeeded();
  await shot(page, `${name}-5-quiz-history`);
  await assertTaps(page, `${name} quiz`);

  /* exercise: run and submit send {files:[{path,content}], stdin?}; responses as-is in the console */
  await next(page);
  await waitStep(page, "exercise");
  await page.locator(".cm-editor").waitFor();
  const pb = await page.locator(".p-problem").boundingBox(), ib = await page.locator(".p-ide").boundingBox();
  if (viewport.width > viewport.height) assert.ok(ib.x >= pb.x + pb.width - 2, "landscape: split");
  else assert.ok(ib.y >= pb.y + pb.height - 2, "portrait: editor below problem");
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("\n// e2e");
  await page.getByRole("button", { name: "실행", exact: true }).click();
  await page.locator('.term-entry[data-action="run"]').waitFor();
  await page.getByRole("button", { name: "입력" }).click();
  await page.fill("textarea.stdin", "loan-24");
  await page.getByRole("button", { name: "제출", exact: true }).click();
  await page.locator('.term-entry[data-action="submit"]').waitFor();
  const term = await page.locator(".term").innerText();
  assert.equal((term.match(/"status": "not_implemented"/g) ?? []).length, 2, "both responses shown");
  if (API === "http") {
    const run = calls.filter((c) => c.m === "POST" && /\/exercises\/[^/]+\/run$/.test(c.path)).at(-1);
    const sub = calls.filter((c) => c.m === "POST" && /\/exercises\/[^/]+\/submit$/.test(c.path)).at(-1);
    assert.equal(run.st, 200); assert.equal(sub.st, 200);
    assert.ok(run.body.files.length >= 1 && run.body.files[0].content.includes("// e2e") && run.body.stdin === undefined, "run body");
    assert.equal(sub.body.stdin, "loan-24", "submit body carries stdin");
  }
  if (viewport.width < viewport.height) await page.locator(".console").scrollIntoViewIfNeeded();
  await shot(page, `${name}-6-exercise-run-submit`);
  await assertTaps(page, `${name} exercise`);

  /* knowledge level from GET /progress */
  await page.goto(url(`/knowledge/${encodeURIComponent(jobId)}`));
  await page.locator(".kn-table tbody tr").first().waitFor();
  assert.ok((await page.locator(".kn-table td.num").allInnerTexts()).some((t) => /\d+\/\d+/.test(t)), "attempt counted");

  /* retryable failure (after the outline gate): retry keeps the id and resumes to the publish gate */
  const r = await createBook(page, { vault: false, fail: "retryable" });
  await approveOutline(page, r);
  await page.locator('.fail-card[data-retryable="true"]').waitFor({ timeout: 30000 });
  assert.match(await page.locator(".fail-card").innerText(), /PROVIDER_TIMEOUT/);
  assert.match(await page.locator(".fail-card").innerText(), /응답 시간이 초과/, "server message shown");
  await shot(page, `${name}-7-fail-retryable`);
  await page.getByRole("button", { name: /다시 시도/ }).click();
  await approvePublish(page, r);
  assert.ok(page.url().includes(`/learn/${encodeURIComponent(r)}/`), "same job id after retry");
  if (API === "http") assert.equal(posted(`/api/jobs/${r}/retry`).at(-1)?.st, 202, "retry 202");

  /* non-retryable failure: no retry button; the API answers 409 NOT_RETRYABLE */
  const f = await createBook(page, { vault: false, fail: "fatal" });
  await approveOutline(page, f);
  await page.locator('.fail-card[data-retryable="false"]').waitFor({ timeout: 30000 });
  assert.match(await page.locator(".fail-card").innerText(), /UNSUPPORTED_CLAIM/);
  assert.equal(await page.getByRole("button", { name: /다시 시도/ }).count(), 0, "retry hidden");
  await shot(page, `${name}-8-fail-not-retryable`);

  /* library = GET /api/jobs: same topic told apart by level and vault chips */
  await page.goto(url("/"));
  await page.locator(`.library-row[data-job="${jobId}"] [data-vault]`).waitFor();
  assert.ok(await page.locator(`.library-row[data-job="${r}"] [data-level="beginner"]`).count() === 1, "level chip");
  assert.equal(await page.locator(`.library-row[data-job="${r}"] [data-vault]`).count(), 0, "no vault chip without vault");
  assert.equal(await page.locator(`.library-row[data-job="${f}"][data-status="failed"]`).count(), 1);
  await shot(page, `${name}-1-library`);
  await assertTaps(page, `${name} home`);
  log(name, "ok");
  return { page, jobId, fatalId: f };
}

await (await scenario("ipad-landscape", { width: 1194, height: 834 }, true)).page.context().close();
await (await scenario("ipad-portrait", { width: 834, height: 1194 }, true)).page.context().close();
const { page: desk, jobId: deskJob, fatalId } = await scenario("desktop", { width: 1440, height: 900 }, false);

/* 409 NOT_RETRYABLE from the API itself, and an unknown topic rejected on creation */
const direct = await desk.evaluate(async ({ id, api }) => {
  if (api !== "http") return null;
  const r = await fetch(`/api/jobs/${encodeURIComponent(id)}/retry`, { method: "POST" });
  return { status: r.status, body: await r.json() };
}, { id: fatalId, api: API });
if (direct) {
  assert.equal(direct.status, 409); assert.equal(direct.body.error.code, "NOT_RETRYABLE"); assert.equal(direct.body.error.retryable, false);
  const at = errors.findIndex((e) => e.includes(`409 POST /api/jobs/${fatalId}/retry`));
  if (at >= 0) errors.splice(at, 1); // asserted above
}
const rowsBefore = await desk.locator(".library-row").count();
await desk.fill("input[name=topic]", "양자역학");
const rejection = API === "http" ? desk.waitForResponse((r) => r.request().method() === "POST" && new URL(r.url()).pathname === "/api/jobs") : null;
await desk.getByRole("button", { name: /생성/ }).click();
const alert = desk.getByRole("alert");
await alert.waitFor();
assert.equal(await alert.innerText(), "이 주제에 맞는 학습 자료 묶음이 필요합니다.");
assert.equal(await desk.locator(".library-row").count(), rowsBefore);
if (rejection) {
  const response = await rejection;
  assert.equal(response.status(), 400);
  assert.deepEqual((await response.json()).error, { code: "SOURCE_PACK_REQUIRED", retryable: false, message: await alert.innerText() });
}

/* viewer settings + dark mode on desktop */
await desk.goto(url(`/learn/${encodeURIComponent(deskJob)}/chapter-1%2Fcontent`));
await waitStep(desk, "content");
await desk.locator(".r-section .r-evidence summary").first().click();
await desk.getByRole("button", { name: "보기 설정" }).click();
await desk.locator(".viewer-panel").waitFor();
await shot(desk, "desktop-9-viewer");
await desk.locator(".viewer-panel .sw-dark").click();
await desk.keyboard.press("Escape");
assert.equal(await desk.evaluate(() => document.documentElement.dataset.theme), "dark");
await shot(desk, "desktop-10-dark-lesson");
const w = await desk.locator(".r-section .prose").first().evaluate((el) => el.getBoundingClientRect().width);
assert.ok(w >= 630 && w <= 720, `reading width ${w}`);
await desk.goto(url(`/learn/${encodeURIComponent(deskJob)}/chapter-1%2Fexercise`));
await waitStep(desk, "exercise");
await shot(desk, "desktop-11-dark-exercise");
await desk.locator(".lhead").getByRole("button", { name: "보기 설정" }).click();
await desk.locator(".viewer-panel .sw-paper").click();
await desk.context().close();

await browser.close();
const x = calls.filter((c) => c.st >= 400);
log(`api calls: ${calls.length}, 4xx: ${x.length} (${[...new Set(x.map((c) => `${c.st} ${c.m} ${c.path.replace(/[0-9a-f-]{36}|mock-[a-z0-9]+/g, ":id")}`))].join(", ")})`);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`E2E OK (${API})`);
