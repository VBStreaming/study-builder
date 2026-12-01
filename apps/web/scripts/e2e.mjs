// Click-through check of the GUI against MockApi (default) or the real local API (E2E_API=http),
// plus the review screenshots. Usage: npm run dev, then npm run e2e
//   BASE=http://127.0.0.1:5173  SHOTS=<dir>  CHROME=/usr/bin/google-chrome  E2E_API=mock|http
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const BASE = process.env.BASE ?? "http://127.0.0.1:5173";
const API = process.env.E2E_API ?? "mock";
const SHOTS = process.env.SHOTS ?? new URL(`../e2e-out/${API}/`, import.meta.url).pathname;
await mkdir(SHOTS, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const errors = [];
const calls = [];
const log = (...a) => console.log("•", ...a);

// The only 4xx the GUI should ever see: 409 NOT_READY while it polls outline/lesson during generation.
const expected4xx = (method, path, st) => st === 409 && method === "GET" && /\/api\/jobs\/[^/]+\/(outline|lesson)$/.test(path);

async function newPage(viewport, touch) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: touch, isMobile: false, locale: "ko-KR", timezoneId: "Asia/Seoul" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource: the server responded with a status of 409/.test(m.text())) errors.push(`console: ${m.text()}`); });
  page.on("response", (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith("/api/")) return;
    const m = r.request().method();
    calls.push({ m, path: u.pathname, st: r.status() });
    if (r.status() >= 400 && !expected4xx(m, u.pathname, r.status())) errors.push(`http ${r.status()} ${m} ${u.pathname}`);
  });
  return page;
}
const shot = async (page, name) => { await page.waitForTimeout(300); await page.screenshot({ path: `${SHOTS}/${name}.png` }); log("shot", name); };
const url = (hash) => `${BASE}/?api=${API}#${hash}`;

async function tapTargets(page) {
  return page.$$eval("button, .btn, .library-row, .qz-opt, .level, .check, .icon-btn, .ide-file, a.tree-step, .tree-tool, .tree-ch-head, .fold > summary", (els) =>
    els.filter((e) => e.offsetParent !== null && !e.closest(".prose")).map((e) => {
      const r = e.getBoundingClientRect();
      return { t: (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 24), h: Math.round(r.height), w: Math.round(r.width) };
    }).filter((x) => x.h < 44 || x.w < 44));
}
const assertTaps = async (page, where) => { const s = await tapTargets(page); assert.deepEqual(s, [], `tap targets < 44px on ${where}: ${JSON.stringify(s)}`); };

async function waitStep(page, type) {
  await page.waitForURL(/#\/learn\/[^/]+\/.+/, { timeout: 30000 });
  const id = decodeURIComponent(page.url().split("/").pop());
  await page.locator(`.learn[data-step="${id}"] :is(.r-title, .p-problem)`).first().waitFor({ timeout: 30000 });
  if (type) assert.ok(id.endsWith(`/${type}`), `expected ${type} step, got ${id}`);
  return id;
}
async function next(page) {
  const before = page.url();
  await page.locator(".lhead .btn-primary").click();
  await page.waitForURL((u) => u.href !== before);
}

async function createBook(page, { topic = "MSA", vault = true, fail = false } = {}) {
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
  if (fail) await page.locator("input[name=simulateFail]").check();
  await page.getByRole("button", { name: /생성/ }).click();
  await page.waitForURL(/#\/jobs\//);
  return decodeURIComponent(page.url().split("/").pop());
}

async function scenario(name, viewport, touch) {
  const page = await newPage(viewport, touch);
  await page.goto(url("/"));
  await page.evaluate(() => localStorage.clear());

  /* generate -> outline approval (generation flow) */
  const jobId = await createBook(page);
  await page.waitForURL(/#\/approve\//, { timeout: 30000 });
  await page.locator(".ol-chapter").first().waitFor();
  assert.equal(await page.getByRole("button", { name: "승인" }).count(), 1, "not approved yet");
  assert.ok(await page.locator(".ol-sections li").count() >= 4, "sections listed");
  await shot(page, `${name}-2-outline`);
  await assertTaps(page, `${name} outline`);
  await page.getByRole("button", { name: "승인" }).click();
  await waitStep(page, "content");
  if (API === "http") assert.ok(calls.some((c) => c.m === "POST" && c.path === `/api/jobs/${jobId}/outline/approve` && c.st === 200), "approve POST");

  /* content (vault book: a known section is folded) */
  assert.ok(await page.locator(".fold-known").count() >= 1, "known section folded");
  await assertTaps(page, `${name} content`);
  await next(page);

  /* quiz: one submission with every item, stored as an attempt, mastery back */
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
  if (API === "http") {
    const posts = calls.filter((c) => c.m === "POST" && c.path.startsWith(`/api/jobs/${jobId}/quiz/`) && c.path.endsWith("/answers"));
    assert.equal(posts.length, 1, "exactly one answers POST");
    assert.equal(posts[0].st, 200, "answers accepted");
  }
  assert.equal(await page.locator(".lhead .btn-primary").isDisabled(), false, "next unlocked");
  await page.locator(".qz-foot").scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 220));
  await shot(page, `${name}-4-lesson-quiz-saved`);
  await assertTaps(page, `${name} quiz`);

  /* exercise: run -> real response in the console */
  await next(page);
  await waitStep(page, "exercise");
  await page.locator(".cm-editor").waitFor();
  const pb = await page.locator(".p-problem").boundingBox(), ib = await page.locator(".p-ide").boundingBox();
  if (viewport.width > viewport.height) assert.ok(ib.x >= pb.x + pb.width - 2, "landscape: split");
  else assert.ok(ib.y >= pb.y + pb.height - 2, "portrait: editor below problem");
  await page.getByRole("button", { name: "실행", exact: true }).click();
  await page.locator(".term .t-body").waitFor();
  assert.match(await page.locator(".term").innerText(), /"status": "not_implemented"/);
  if (API === "http") assert.ok(calls.some((c) => c.m === "POST" && /\/exercises\/[^/]+\/run$/.test(c.path) && c.st === 200), "run endpoint 200");
  if (viewport.width < viewport.height) await page.locator(".console").scrollIntoViewIfNeeded();
  await shot(page, `${name}-5-exercise-run`);
  await assertTaps(page, `${name} exercise`);

  /* knowledge level from GET /progress */
  await page.goto(url(`/knowledge/${encodeURIComponent(jobId)}`));
  await page.locator(".kn-table tbody tr").first().waitFor();
  const answered = await page.locator(".kn-table td.num").allInnerTexts();
  assert.ok(answered.some((t) => /\d+\/\d+/.test(t)), "attempt counted");
  assert.ok(await page.locator('.kn-table tr[data-concept="data-boundary"]').innerText().then((t) => /새 내용|복습|아는 내용/.test(t)));
  await shot(page, `${name}-3-knowledge`);

  /* library = GET /api/jobs */
  await page.goto(url("/"));
  await page.locator(`.library-row[data-job="${jobId}"]`).waitFor();
  await shot(page, `${name}-1-library`);
  await assertTaps(page, `${name} home`);

  /* failure -> retry (POST /retry keeps the id) */
  const failId = API === "mock" ? await createBook(page, { vault: false, fail: true }) : await createBook(page, { topic: "양자역학", vault: false });
  if (API === "mock") {
    await page.waitForURL(/#\/approve\//, { timeout: 30000 });
    await page.getByRole("button", { name: "승인" }).click();
  }
  await page.locator(".fail-card").waitFor({ timeout: 30000 });
  assert.match(await page.locator(".fail-card").innerText(), API === "mock" ? /PROVIDER_TIMEOUT/ : /SOURCE_PACK_REQUIRED/);
  await shot(page, `${name}-6-retry`);
  const retry = page.getByRole("button", { name: /다시 시도/ });
  if (API === "mock") {
    await retry.click();
    await waitStep(page, "content");
    assert.ok(page.url().includes(`/learn/${failId}/`), "same job id and approved outline after retry");
  } else {
    assert.equal(await retry.isDisabled(), true, "permanent failure cannot be retried");
  }
  log(name, "ok");
  return { page, jobId };
}

await (await scenario("ipad-landscape", { width: 1194, height: 834 }, true)).page.context().close();
await (await scenario("ipad-portrait", { width: 834, height: 1194 }, true)).page.context().close();
const { page: desk, jobId: deskJob } = await scenario("desktop", { width: 1440, height: 900 }, false);

/* viewer settings + dark mode on desktop */
await desk.goto(url(`/learn/${encodeURIComponent(deskJob)}/chapter-1%2Fcontent`));
await waitStep(desk, "content");
await desk.locator(".r-evidence summary").first().click();
await desk.getByRole("button", { name: "보기 설정" }).click();
await desk.locator(".viewer-panel").waitFor();
await shot(desk, "desktop-7-viewer");
await desk.locator(".viewer-panel .sw-dark").click();
await desk.keyboard.press("Escape");
assert.equal(await desk.evaluate(() => document.documentElement.dataset.theme), "dark");
await shot(desk, "desktop-8-dark-content");
const w = await desk.locator(".r-section .prose").first().evaluate((el) => el.getBoundingClientRect().width);
assert.ok(w >= 630 && w <= 720, `reading width ${w}`);
await desk.locator(".viewer-panel .sw-paper").click().catch(() => {});
await desk.context().close();

await browser.close();
const x = calls.filter((c) => c.st >= 400);
log(`api calls: ${calls.length}, expected 409 NOT_READY polls: ${x.length}`);
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log(`E2E OK (${API})`);
