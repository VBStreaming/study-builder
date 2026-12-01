// Click-through check of the GUI in mock mode, plus the review screenshots.
// Usage: npm run dev (in another shell), then: npm run e2e
//   BASE=http://127.0.0.1:5173  SHOTS=<dir>  CHROME=/usr/bin/google-chrome
import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";

const BASE = process.env.BASE ?? "http://127.0.0.1:5173";
const SHOTS = process.env.SHOTS ?? new URL("../e2e-out/", import.meta.url).pathname;
const API = process.env.E2E_API ?? "mock";
await mkdir(SHOTS, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? "/usr/bin/google-chrome", args: ["--no-sandbox"] });
const errors = [];
const log = (...a) => console.log("•", ...a);

async function newPage(viewport, touch) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 2, hasTouch: touch, isMobile: false, locale: "ko-KR" });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  // HTTP mode has two expected 4xx: partial quiz answers (400, client falls back to full submission)
  // and the practice run endpoint that the API does not have yet (404 -> client not_implemented).
  const expected = (path, st) => (st === 400 && /\/quiz\/[^/]+\/answers$/.test(path)) || (st === 404 && /\/practice\/[^/]+\/(run|test|submit)$/.test(path));
  page.on("response", (r) => { const path = new URL(r.url()).pathname; if (r.status() >= 400 && !expected(path, r.status())) errors.push(`http ${r.status()} ${path}`); });
  page.on("console", (m) => { if (m.type() === "error" && !(API === "http" && /Failed to load resource/.test(m.text()))) errors.push(`console: ${m.text()}`); });
  return page;
}
const shot = async (page, name) => { await page.waitForTimeout(250); await page.screenshot({ path: `${SHOTS}/${name}.png` }); log("shot", name); };
const url = (hash, q = "") => `${BASE}/?api=${API}${q}#${hash}`;

async function tapTargets(page) {
  // Every visible interactive control must be at least 44px in its smaller hit dimension (inline text links excluded).
  return page.$$eval("button, .btn, .library-row, .iq-opt, .level, .check, .icon-btn, .ide-file, .tree-step, .tree-tool", (els) =>
    els.filter((e) => e.offsetParent !== null && !e.closest(".prose")).map((e) => {
      const r = e.getBoundingClientRect();
      return { t: (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 24), h: Math.round(r.height), w: Math.round(r.width) };
    }).filter((x) => x.h < 44 || x.w < 44));
}


async function startBook(page, { vault = false, fail = false } = {}) {
  await page.goto(url("/"));
  await page.getByRole("button", { name: "MSA", exact: true }).click();
  if (vault) {
    await page.locator(".level", { hasText: "기초" }).click();
    await page.getByText("Obsidian 볼트").click();
    await page.fill("input[name=vaultPath]", "fixtures/vault-backend-student");
    assert.equal(await page.getByRole("button", { name: /생성/ }).isDisabled(), true, "consent required");
    await page.locator("input[name=consent]").check();
  }
  if (fail) await page.locator("input[name=simulateFail]").check();
}

/** Answer every unsolved inline check question on the current step by trying options in order. */
async function solveQuizzes(page) {
  const ids = await page.locator(".iq:not(.is-solved)").evaluateAll((els) => els.map((e) => e.dataset.item));
  for (const id of ids) {
    const q = page.locator(`.iq[data-item="${id}"]`);
    const opts = q.locator("button[role=radio]");
    const n = await opts.count();
    for (let i = 0; i < n; i++) {
      if (await q.evaluate((el) => el.classList.contains("is-solved"))) break;
      await opts.nth(i).click();
      const ok = q.getByRole("button", { name: "확인", exact: true });
      if (await ok.isDisabled()) continue; // this option was already tried
      await ok.click();
      await page.waitForFunction((sel) => { const el = document.querySelector(sel); return el && (el.classList.contains("is-solved") || el.classList.contains("is-wrong")); }, `.iq[data-item="${id}"]`);
    }
    assert.ok(await q.evaluate((el) => el.classList.contains("is-solved")), `solved ${id}`);
  }
}
const next = (page) => page.locator(".lhead-nav .btn-primary");
async function advance(page) {
  const before = page.url();
  if (await next(page).isDisabled()) { await page.screenshot({ path: "/tmp/stuck.png", fullPage: true }); throw new Error(`next disabled at ${before}`); }
  await next(page).click();
  await page.waitForURL((u) => u.href !== before);
  await waitStep(page);
}
async function toPractice(page) {
  for (let guard = 0; guard < 30 && !(await page.locator(".p-problem").count()); guard++) {
    await solveQuizzes(page);
    await advance(page);
  }
  await page.locator(".cm-editor").waitFor();
}
async function waitStep(page) {
  await page.waitForURL(/#\/learn\/[^/]+\/.+/, { timeout: 60000 });
  const id = decodeURIComponent(page.url().split("/").pop());
  await page.locator(`.learn[data-step="${id}"] :is(.r-title, .p-problem)`).first().waitFor({ timeout: 60000 });
}

/* ---------- HTTP mode (local API on 127.0.0.1:4317) ---------- */
if (API === "http") {
  const page = await newPage({ width: 1194, height: 834 }, true);
  for (const vault of [false, true]) {
    await page.evaluate(() => localStorage.clear()).catch(() => {});
    await startBook(page, { vault });
    await page.getByRole("button", { name: /생성/ }).click();
    await page.waitForURL(/#\/learn\//, { timeout: 60000 });
    await waitStep(page);
    assert.equal(await page.locator(".r-folded").count() > 0, vault, `http vault=${vault} folded`);
    // Walk lessons until the first practice step, answering check questions through the API.
    for (let guard = 0; guard < 30 && !(await page.locator(".p-problem").count()); guard++) {
      await solveQuizzes(page);
      if (vault && guard === 0) await shot(page, "http-landscape-lesson");
      await next(page).click();
      await waitStep(page);
    }
    await page.locator(".cm-editor").waitFor();
    assert.ok(await page.locator(".p-criteria li, .p-problem li").count() >= 1, "criteria rendered");
    await page.getByRole("button", { name: "실행", exact: true }).click();
    await page.locator(".term .t-status").waitFor();
    if (vault) await shot(page, "http-landscape-practice");
    log(`http vault=${vault} ok`);
  }
  await page.goto(url("/"));
  await page.fill("input[name=topic]", "양자역학");
  await page.getByRole("button", { name: /생성/ }).click();
  await page.locator(".fail-card").waitFor({ timeout: 20000 });
  assert.match(await page.locator(".fail-card").innerText(), /SOURCE_PACK_REQUIRED/);
  log("http failure ok");
  await browser.close();
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
  console.log("E2E OK (http)");
  process.exit(0);
}

/* ---------- iPad portrait: input -> progress -> lesson -> practice (stacked) ---------- */
{
  const page = await newPage({ width: 834, height: 1194 }, true);
  await page.goto(url("/"));
  await page.evaluate(() => localStorage.clear());
  await startBook(page, { vault: true });
  await shot(page, "ipad-portrait-1-input");
  let small = await tapTargets(page);
  assert.deepEqual(small, [], `tap targets < 44px on input: ${JSON.stringify(small)}`);
  await page.getByRole("button", { name: /생성/ }).click();
  await page.waitForURL(/#\/jobs\//);
  await page.locator('.stage.is-current[data-stage="drafts"]').waitFor({ timeout: 15000 });
  await shot(page, "ipad-portrait-2-progress");
  await page.waitForURL(/#\/learn\//, { timeout: 20000 });
  await waitStep(page);
  assert.ok(await page.locator(".r-folded").count() >= 1, "known section folded");
  assert.equal(await next(page).isDisabled(), true, "next locked until quiz solved");
  await solveQuizzes(page);
  assert.equal(await next(page).isDisabled(), false, "next unlocked");
  await page.getByRole("button", { name: "커리큘럼 펼치기" }).click();
  await page.locator(".drawer .tree-step").first().waitFor();
  await shot(page, "ipad-portrait-3-tree");
  await page.keyboard.press("Escape");
  await page.locator(".drawer-backdrop").click({ position: { x: 820, y: 1100 } }).catch(() => {});
  await page.goto(url("/learn/demo-msa-beginner"));
  await page.evaluate(() => localStorage.clear());
  await page.goto(url("/learn/demo-msa-beginner"));
  await waitStep(page);
  await toPractice(page);
  const pb = await page.locator(".p-problem").boundingBox(), ib = await page.locator(".p-ide").boundingBox();
  assert.ok(ib.y >= pb.y + pb.height - 2, "portrait: editor stacked below problem");
  await shot(page, "ipad-portrait-4-practice");
  log("portrait flow ok");

  /* failure + retry */
  await startBook(page, { fail: true });
  await page.getByRole("button", { name: /생성/ }).click();
  await page.locator(".fail-card").waitFor({ timeout: 20000 });
  assert.match(await page.locator(".fail-card").innerText(), /PROVIDER_TIMEOUT/);
  await shot(page, "ipad-portrait-5-failed");
  await page.getByRole("button", { name: /다시 시도/ }).click();
  await page.waitForURL(/#\/learn\//, { timeout: 25000 });
  await waitStep(page);
  assert.equal(await page.locator(".r-folded").count(), 0, "beginner run has nothing folded");
  log("failure/retry ok");

  await page.goto(url("/"));
  await page.fill("input[name=topic]", "양자역학");
  await page.getByRole("button", { name: /생성/ }).click();
  await page.locator(".fail-card").waitFor({ timeout: 10000 });
  assert.match(await page.locator(".fail-card").innerText(), /SOURCE_PACK_REQUIRED/);
  log("unknown topic ok");
  await page.context().close();
}

/* ---------- iPad landscape: lesson with inline quiz, split practice ---------- */
{
  const page = await newPage({ width: 1194, height: 834 }, true);
  await page.goto(url("/"));
  await page.evaluate(() => localStorage.clear());
  await page.goto(url("/learn/demo-msa-backend"));
  await waitStep(page);
  await page.getByRole("button", { name: "펼치기" }).click();
  // Pick a wrong option first so the shot shows both states of the inline check.
  const q = page.locator(".iq").first();
  await q.scrollIntoViewIfNeeded();
  await solveQuizzes(page);
  await advance(page);
  const q2 = page.locator(".iq").first();
  await q2.locator("button[role=radio]").nth(0).click();
  await q2.getByRole("button", { name: "확인", exact: true }).click();
  await page.waitForTimeout(300);
  await q2.scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -260));
  await shot(page, "ipad-landscape-1-lesson-quiz");
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "ipad-landscape-2-lesson-top");
  const small = await tapTargets(page);
  assert.deepEqual(small, [], `tap targets < 44px on lesson: ${JSON.stringify(small)}`);
  await toPractice(page);
  const pb = await page.locator(".p-problem").boundingBox(), ib = await page.locator(".p-ide").boundingBox();
  assert.ok(ib.x >= pb.x + pb.width - 2, "landscape: split");
  await page.getByRole("button", { name: "실행", exact: true }).click();
  await page.locator(".term .t-status").waitFor();
  assert.match(await page.locator(".term").innerText(), /not_implemented/);
  await shot(page, "ipad-landscape-3-practice");
  await page.context().close();
}

/* ---------- Desktop: home, lesson, viewer settings, dark mode practice ---------- */
{
  const page = await newPage({ width: 1440, height: 900 }, false);
  await page.goto(url("/"));
  await page.evaluate(() => localStorage.clear());
  await page.goto(url("/"));
  await page.locator(".library-row").first().waitFor();
  await shot(page, "desktop-0-home");
  await page.locator('a.library-row[href*="demo-msa-beginner"]').click();
  await waitStep(page);
  await shot(page, "desktop-1-lesson");
  await page.getByRole("button", { name: "보기 설정" }).click();
  await page.locator(".viewer-panel").waitFor();
  await shot(page, "desktop-2-viewer");
  await page.locator(".viewer-panel .sw-dark").click();
  await page.keyboard.press("Escape");
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
  await shot(page, "desktop-3-dark-lesson");
  await toPractice(page);
  await page.locator(".cm-content").click();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("\n// TODO\n");
  await page.getByRole("button", { name: "실행", exact: true }).click();
  await page.locator(".term .t-status").waitFor();
  await shot(page, "desktop-4-dark-practice");
  // Width of the reading column stays within the e-book range.
  await page.getByRole("button", { name: "보기 설정" }).click();
  await page.locator(".viewer-panel .sw-paper").click();
  await page.keyboard.press("Escape");
  await page.goto(url("/learn/demo-msa-beginner/chapter-1-section-2"));
  await waitStep(page);
  const w = await page.locator(".r-body").evaluate((el) => el.getBoundingClientRect().width);
  assert.ok(w >= 600 && w <= 720, `reading width ${w}`);
  log("desktop ok");
  await page.context().close();
}

await browser.close();
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("E2E OK");
