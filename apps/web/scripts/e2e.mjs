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
  page.on("console", (m) => { if (m.type() === "error") errors.push(`console: ${m.text()}`); });
  return page;
}
const shot = async (page, name) => { await page.waitForTimeout(250); await page.screenshot({ path: `${SHOTS}/${name}.png` }); log("shot", name); };
const url = (hash, q = "") => `${BASE}/?api=${API}${q}#${hash}`;

async function tapTargets(page) {
  // Every visible interactive control must be at least 44px in its smaller hit dimension (inline text links excluded).
  return page.$$eval("button, .btn, .seg a, .toc-chapter, .library-row, .option, .level, .check, .icon-btn, .file-tab", (els) =>
    els.filter((e) => e.offsetParent !== null && !e.closest(".md")).map((e) => {
      const r = e.getBoundingClientRect();
      return { t: (e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 24), h: Math.round(r.height), w: Math.round(r.width) };
    }).filter((x) => x.h < 44 || x.w < 44));
}

/* ---------- HTTP mode (local API on 127.0.0.1:4317): generate, read, grade ---------- */
if (API === "http") {
  const page = await newPage({ width: 1194, height: 834 }, true);
  for (const vault of [false, true]) {
    await page.goto(url("/"));
    await page.getByRole("button", { name: "MSA", exact: true }).click();
    if (vault) {
      await page.getByText("Obsidian 볼트 폴더 연결").click();
      await page.fill("input[name=vaultPath]", "fixtures/vault-backend-student");
      await page.locator("input[name=consent]").check();
    }
    await page.getByRole("button", { name: /학습서 생성/ }).click();
    await page.waitForURL(/#\/read\/.+\/chapter-1/, { timeout: 60000 });
    await page.locator(".section, .folded").first().waitFor();
    assert.equal(await page.locator(".folded").count() > 0, vault, `http vault=${vault} folded`);
    if (vault) await shot(page, "http-landscape-reading");
    await page.getByRole("link", { name: /퀴즈 풀기/ }).click();
    const cards = page.locator(".q-card");
    await cards.first().waitFor();
    for (let i = 0; i < await cards.count(); i++) await cards.nth(i).locator(".option").nth(1).click();
    await page.getByRole("button", { name: "채점하기" }).click();
    await page.locator(".score").waitFor();
    assert.ok(await page.locator(".option.is-answer").count() >= 1, "server returned correctIndex");
    if (vault) await shot(page, "http-landscape-quiz");
    await page.getByRole("link", { name: "실습 보기" }).first().click();
    await page.locator(".editor textarea").waitFor();
    assert.match(await page.locator(".guide").innerText(), /decide/);
    assert.ok(await page.locator(".criteria li").count() >= 1, "criteria rendered");
    if (vault) await shot(page, "http-landscape-practice");
    log(`http vault=${vault} ok`);
  }
  await page.goto(url("/"));
  await page.fill("input[name=topic]", "양자역학");
  await page.getByRole("button", { name: /학습서 생성/ }).click();
  await page.locator(".fail-card").waitFor({ timeout: 20000 });
  assert.match(await page.locator(".fail-card").innerText(), /SOURCE_PACK_REQUIRED/);
  log("http failure ok");
  await browser.close();
  if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
  console.log("E2E OK (http)");
  process.exit(0);
}

/* ---------- iPad portrait: input -> progress -> reading -> quiz ---------- */
{
  const page = await newPage({ width: 834, height: 1194 }, true);
  await page.goto(url("/"));
  await page.evaluate(() => localStorage.clear());
  await page.goto(url("/"));
  await page.getByRole("button", { name: "MSA", exact: true }).click();
  await page.getByText("기초 있음").click();
  await page.getByText("Obsidian 볼트 폴더 연결").click();
  await page.fill("input[name=vaultPath]", "fixtures/vault-backend-student");
  assert.equal(await page.getByRole("button", { name: /학습서 생성/ }).isDisabled(), true, "consent required");
  await page.locator("input[name=consent]").check();
  await shot(page, "ipad-portrait-1-input");
  const small = await tapTargets(page);
  assert.deepEqual(small, [], `tap targets < 44px on input: ${JSON.stringify(small)}`);
  await page.getByRole("button", { name: /학습서 생성/ }).click();
  await page.waitForURL(/#\/jobs\//);
  await page.locator('.stage.is-current[data-stage="drafts"]').waitFor({ timeout: 15000 });
  await shot(page, "ipad-portrait-2-progress");
  await page.waitForURL(/#\/read\/.+\/chapter-1/, { timeout: 20000 });
  await page.locator(".section").first().waitFor();
  // Personalised (vault) run -> section 1 known & folded, evidence = path/concept/reason only.
  assert.ok(await page.locator(".folded").count() >= 1, "known section folded");
  assert.match(await page.locator(".folded .evidence-path").first().innerText(), /REST API 설계\.md/);
  await shot(page, "ipad-portrait-3-reading");
  await page.getByRole("button", { name: "목차" }).click();
  await page.locator(".drawer .toc-chapter").nth(1).waitFor();
  await page.locator(".drawer-backdrop").click({ position: { x: 800, y: 600 } });
  await page.getByRole("link", { name: /퀴즈 풀기/ }).click();
  await page.waitForURL(/#\/quiz\//);
  const cards = page.locator(".q-card");
  await cards.first().waitFor();
  assert.equal(await cards.count(), 2);
  await cards.nth(0).locator(".option").nth(1).click();
  await cards.nth(1).locator(".option").nth(0).click();
  await page.getByRole("button", { name: "채점하기" }).click();
  await page.locator(".score").waitFor();
  assert.equal((await page.locator(".score-num b").innerText()).trim(), "1");
  assert.equal(await page.locator(".q-card.is-wrong").count(), 1);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "ipad-portrait-4-quiz");
  log("portrait flow ok");

  /* failure + retry */
  await page.goto(url("/"));
  await page.getByRole("button", { name: "MSA", exact: true }).click();
  await page.locator("input[name=simulateFail]").check();
  await page.getByRole("button", { name: /학습서 생성/ }).click();
  await page.locator(".fail-card").waitFor({ timeout: 20000 });
  assert.match(await page.locator(".fail-card").innerText(), /PROVIDER_TIMEOUT/);
  await shot(page, "ipad-portrait-5-failed");
  await page.getByRole("button", { name: /다시 시도/ }).click();
  await page.waitForURL(/#\/read\//, { timeout: 25000 });
  assert.equal(await page.locator(".folded").count(), 0, "beginner run has nothing folded");
  log("failure/retry ok");

  /* unknown topic fails at request */
  await page.goto(url("/"));
  await page.fill("input[name=topic]", "양자역학");
  await page.getByRole("button", { name: /학습서 생성/ }).click();
  await page.locator(".fail-card").waitFor({ timeout: 10000 });
  assert.match(await page.locator(".fail-card").innerText(), /SOURCE_PACK_REQUIRED/);
  log("unknown topic ok");
  await page.context().close();
}

/* ---------- iPad landscape reading ---------- */
{
  const page = await newPage({ width: 1194, height: 834 }, true);
  await page.goto(url("/read/demo-msa-backend/chapter-2"));
  await page.locator(".section").first().waitFor();
  await shot(page, "ipad-landscape-reading");
  const small = await tapTargets(page);
  assert.deepEqual(small, [], `tap targets < 44px on landscape reading: ${JSON.stringify(small)}`);
  await page.goto(url("/practice/demo-msa-backend/chapter-2"));
  await page.locator(".editor textarea").waitFor();
  await shot(page, "ipad-landscape-practice");
  await page.context().close();
}

/* ---------- Desktop: both textbooks, quiz result, practice ---------- */
{
  const page = await newPage({ width: 1440, height: 900 }, false);
  await page.goto(url("/"));
  await page.evaluate(() => localStorage.clear());
  await page.goto(url("/"));
  await shot(page, "desktop-0-home");
  for (const [id, expectFolded] of [["demo-msa-beginner", 0], ["demo-msa-backend", 1]]) {
    await page.goto(url("/"));
    await page.locator(`a.library-row[href*="${id}"]`).click();
    await page.waitForURL(new RegExp(`#/read/${id}/chapter-1`));
    await page.locator(".section").first().waitFor();
    assert.equal(await page.locator(".folded").count(), expectFolded, `${id} folded count`);
    for (const ch of ["chapter-1", "chapter-2"]) {
      await page.goto(url(`/quiz/${id}/${ch}`));
      const cards = page.locator(".q-card");
      await cards.first().waitFor();
      const n = await cards.count();
      for (let i = 0; i < n; i++) await cards.nth(i).locator(".option").nth(1).click();
      await page.getByRole("button", { name: "채점하기" }).click();
      await page.locator(".score").waitFor();
      assert.equal((await page.locator(".score-num b").innerText()).trim(), String(n), `${id}/${ch} all correct`);
    }
    log(id, "read + quizzes ok");
  }
  await page.goto(url("/read/demo-msa-backend/chapter-1"));
  await page.locator(".folded").waitFor();
  await shot(page, "desktop-1-reading");
  await page.getByRole("button", { name: "펼치기" }).click();
  await page.locator(".section.is-known .md").waitFor();
  await page.goto(url("/quiz/demo-msa-beginner/chapter-2"));
  const cards = page.locator(".q-card");
  await cards.first().waitFor();
  await cards.nth(0).locator(".option").nth(1).click();
  await cards.nth(1).locator(".option").nth(0).click();
  await page.getByRole("button", { name: "채점하기" }).click();
  await page.locator(".score").waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "desktop-2-quiz-result");
  await page.goto(url("/practice/demo-msa-beginner/chapter-1"));
  const ta = page.locator(".editor textarea");
  await ta.waitFor();
  await ta.click();
  await ta.press("Control+End");
  await ta.type("\n// TODO: GET /resources/<id> 또는 delegate:<owner>\n");
  await page.getByRole("button", { name: "실행", exact: true }).click();
  await page.locator(".not-impl").waitFor();
  assert.match(await page.locator(".not-impl").innerText(), /not_implemented/);
  await shot(page, "desktop-3-practice");
  await page.context().close();
}

await browser.close();
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("E2E OK");
