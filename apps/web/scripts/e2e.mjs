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

async function newPage(viewport, touch, storageState) {
  const ctx = await browser.newContext({ storageState, viewport, deviceScaleFactor: 2, hasTouch: touch, isMobile: false, locale: "ko-KR", timezoneId: "Asia/Seoul" });
  // Keepalive requests sent while a page unloads are not reported to Playwright; log them in sessionStorage (survives reloads).
  await ctx.addInitScript(() => {
    const f = window.fetch.bind(window);
    window.fetch = (input, init) => {
      if (init?.keepalive) {
        const log = JSON.parse(sessionStorage.getItem("e2e.keepalive") ?? "[]");
        sessionStorage.setItem("e2e.keepalive", JSON.stringify([...log, `${init.method ?? "GET"} ${String(input)}`]));
      }
      return f(input, init);
    };
  });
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
  await page.locator('.outline[data-gate="publish"][data-status="awaiting_publish_approval"] .dr-stage .r-title').first().waitFor({ timeout: 30000 });
  if (API === "http") assert.ok(calls.some((c) => c.m === "GET" && c.path === `/api/jobs/${jobId}/draft` && c.st === 200), "GET /draft");
  if (shotName) {
    // the draft is rendered with the lesson renderers, read-only
    assert.ok(await page.locator(".dr-step").count() >= 3, "draft steps");
    assert.ok(await page.locator(".dr-stage .r-section").count() >= 1, "draft sections");
    await page.locator('.dr-step[data-step$="/quiz"]').first().click();
    await page.locator(".dr-stage .qz").first().waitFor();
    assert.equal(await page.locator(".dr-stage .qz-opt:not([disabled])").count(), 0, "draft quiz is read-only");
    await page.locator('.dr-step[data-step$="/exercise"]').first().click();
    await page.locator(".dr-stage .p-title").waitFor();
    assert.doesNotMatch(await page.locator(".dr-stage").innerText(), /hidden/i, "hiddenSetId never shown");
    await page.locator('.dr-step[data-step$="/content"]').first().click();
    const sec = page.locator(".dr-stage .r-section").filter({ has: page.locator(".r-evidence") }).first();
    await sec.locator(".r-evidence summary").click();
    await page.evaluate(() => window.scrollTo(0, 0));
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

  /* unknown topic: POST /api/jobs answers 400 SOURCE_PACK_REQUIRED; the input shows it and the pack topics */
  await page.reload();
  await page.locator(".pack [data-topic]").first().waitFor();
  await page.fill("input[name=topic]", "양자역학");
  await page.getByRole("button", { name: /생성/ }).click();
  await page.locator(".topic-error").waitFor();
  assert.equal(await page.locator(".topic-error").innerText(), "이 주제에 맞는 학습 자료 묶음이 필요합니다.");
  assert.equal(await page.locator(".pack-suggest.is-hint").count(), 1, "pack topics highlighted");
  assert.equal(await page.locator("input[name=topic]").getAttribute("aria-invalid"), "true");
  assert.ok(page.url().endsWith("#/"), "stays on input");
  if (API === "http") assert.equal(posted("/api/jobs").at(-1)?.st, 400, "400 on creation");
  await shot(page, `${name}-0-input-unknown-topic`);
  await assertTaps(page, `${name} input`);
  const pick = page.locator('.pack[data-pack="msa"] [data-topic]').last();
  const picked = await pick.getAttribute("data-topic");
  await pick.click();
  assert.equal(await page.locator("input[name=topic]").inputValue(), picked, "pack topic selected");
  assert.equal(await page.locator(".topic-error").count(), 0, "error cleared on selection");
  await shot(page, `${name}-0b-input-pack-selected`);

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
  // chapter.intro and chapter.objectives (vault book, chapter 1)
  assert.equal(await page.locator(".reading .r-intro").count(), 1, "intro drawn");
  assert.match(await page.locator(".r-intro").innerText(), /적용 맥락/);
  const outcomes = await page.locator(".r-objectives li").allInnerTexts();
  assert.equal(outcomes.length, 2, "objectives listed");
  assert.doesNotMatch(await page.locator(".reading").innerText(), /목표:/, "section goal lines dropped when objectives exist");
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, `${name}-4a-chapter-intro-objectives`);
  await sec.scrollIntoViewIfNeeded();
  await shot(page, `${name}-4-lesson-sections`);
  await assertTaps(page, `${name} content`);
  const contentId = idFromUrl(page);
  await next(page);
  if (API === "http") {
    const read = await page.waitForResponse((r) => r.request().method() === "POST" && r.url().includes("/steps/"), { timeout: 5000 }).catch(() => null);
    const hit = calls.find((c) => c.m === "POST" && c.path === `/api/jobs/${jobId}/steps/${encodeURIComponent(contentId)}/read`) ?? (read && { st: read.status() });
    assert.equal(hit?.st, 200, "POST /steps/:stepId/read (encoded)");
  }

  /* quiz: one submission with every item = one stored attempt; history from GET /quiz-attempts */
  await waitStep(page, "quiz");
  assert.equal(await page.locator(".lhead .btn-primary").isDisabled(), true, "next locked before quiz submit");
  const items = page.locator(".qz");
  const n = await items.count();
  assert.ok(n >= 2);
  const questions = await page.locator(".qz-q").allInnerTexts();
  assert.equal(questions.length, outcomes.length);
  for (const [i, question] of questions.entries()) {
    assert.ok(question.startsWith(`학습 목표 ‘${outcomes[i]}’에 비춰 볼 때, 학습서에서 확인한 설명은 무엇인가요?`));
    assert.doesNotMatch(question, /목표:/, "no duplicate goal sentence");
  }
  // first attempt all right (index 0 in the synthetic set)
  for (let i = 0; i < n; i++) await items.nth(i).locator(".qz-opt").nth(0).click();
  await page.getByRole("button", { name: "제출" }).click();
  await page.locator(".qz-score").waitFor();
  assert.match(await page.locator(".qz-score").innerText(), new RegExp(`${n}/${n}`));
  assert.ok(await page.locator(".qz-mastery li").count() >= 1, "mastery returned");
  assert.equal(await page.locator(".qz-opt.is-correct").count(), n, "correct option shown per item");
  await page.locator(".qz-history li").first().waitFor();
  assert.equal(await page.locator(".qz-history li").count(), 1, "one attempt in history");
  assert.equal(await page.locator(".lhead .btn-primary").isDisabled(), false, "next unlocked after submit");
  // second attempt: first item right, the rest wrong -> mixed
  await page.getByRole("button", { name: "다시 풀기" }).click();
  for (let i = 0; i < n; i++) await items.nth(i).locator(".qz-opt").nth(i === 0 ? 0 : 1).click();
  await page.getByRole("button", { name: "제출" }).click();
  await page.locator(".qz-history li:nth-child(2)").waitFor();
  assert.match(await page.locator(".qz-score").innerText(), new RegExp(`1/${n}`));
  // gate, history and per-item correctness survive a reload; nothing about grades is in the browser
  assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter((k) => !k.startsWith("sb.code.") && !k.startsWith("sb.viewer") && !k.startsWith("sb.mock."))), [], "no browser-side learning records");
  await page.reload();
  await waitStep(page, "quiz");
  await page.locator(".qz-history li:nth-child(2)").waitFor();
  assert.equal(await page.locator(".lhead .btn-primary").isDisabled(), false, "gate from server history");
  const marks = await page.locator(".qz").evaluateAll((els) => els.map((e) => e.dataset.correct));
  assert.deepEqual(marks, Array.from({ length: n }, (_, i) => String(i === 0)), "per-item correctness from the last attempt");
  assert.equal(await page.locator(".qz-mark.ok").count(), 1);
  assert.equal(await page.locator(".qz-history li:first-child .qh-marks i.bad").count(), n - 1, "per-item marks in history");
  if (API === "http") {
    const posts = calls.filter((c) => c.m === "POST" && c.path.startsWith(`/api/jobs/${jobId}/quiz/`) && c.path.endsWith("/answers"));
    assert.equal(posts.length, 2, "two answers POSTs");
    assert.ok(posts.every((p) => p.st === 200 && p.body.answers.length === n), "whole quiz per POST");
    assert.ok(calls.some((c) => c.m === "GET" && c.path === `/api/jobs/${jobId}/quiz-attempts` && c.st === 200), "quiz-attempts read");
  }
  await shot(page, `${name}-5-quiz-item-correctness`);
  await page.locator(".qz-history").scrollIntoViewIfNeeded();
  await shot(page, `${name}-5b-quiz-history`);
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
  // run history comes from GET /progress runs after a reload
  await page.reload();
  await waitStep(page, "exercise");
  await page.locator(".term-entry.is-history").nth(1).waitFor();
  assert.deepEqual(await page.locator(".term-entry.is-history").evaluateAll((els) => els.map((e) => e.dataset.action)), ["run", "submit"], "run history from server");
  await page.getByRole("button", { name: "실행", exact: true }).click();
  await page.locator('.term-entry:not(.is-history)[data-action="run"]').waitFor();
  await page.locator('.console-count[data-runs="3"]').waitFor();
  if (viewport.width < viewport.height) await page.locator(".console").scrollIntoViewIfNeeded();
  await shot(page, `${name}-6-exercise-run-history`);
  await assertTaps(page, `${name} exercise`);

  /* tree completion marks from the server (readSteps, quiz-attempts, runs) after a reload */
  await page.goto(url(`/learn/${encodeURIComponent(jobId)}/${encodeURIComponent(contentId)}`));
  await page.reload();
  await waitStep(page, "content");
  if (!(await page.locator(".tree-col").count())) { await page.locator(".lhead .icon-btn").first().click(); await page.locator(".drawer .tree").waitFor(); }
  const ch1 = contentId.split("/")[0];
  for (const t of ["quiz", "exercise"]) await page.locator(`a.tree-step.is-done[data-step="${ch1}/${t}"]`).waitFor();
  assert.ok(await page.locator(".tree-ch-count").first().innerText().then((t) => t.startsWith("2/") || t.startsWith("3/")), "chapter count");
  // the content step itself is current; leave and come back to see its done mark
  await page.goto(url(`/learn/${encodeURIComponent(jobId)}/${encodeURIComponent(`${ch1}/quiz`)}`));
  await waitStep(page, "quiz");
  if (!(await page.locator(".tree-col").count())) { await page.locator(".lhead .icon-btn").first().click(); await page.locator(".drawer .tree").waitFor(); }
  await page.locator(`a.tree-step.is-done[data-step="${contentId}"]`).waitFor();
  // chapter 2 opens once chapter 1's quiz was submitted; chapter 1 shows all three marks
  await page.goto(url(`/learn/${encodeURIComponent(jobId)}/${encodeURIComponent("chapter-2/content")}`));
  await waitStep(page, "content");
  if (!(await page.locator(".tree-col").count())) { await page.locator(".lhead .icon-btn").first().click(); await page.locator(".drawer .tree").waitFor(); }
  assert.equal(await page.locator(`a.tree-step.is-done[data-step^="${ch1}/"]`).count(), 3, "chapter 1 done marks");
  await shot(page, `${name}-4b-lesson-tree-done`);

  /* leaving a content step through the tree records it read once; it survives a reload */
  const ch2 = "chapter-2/content";
  const readPosts = (sid) => calls.filter((c) => c.m === "POST" && c.path === `/api/jobs/${jobId}/steps/${encodeURIComponent(sid)}/read`);
  const readResp = API === "http" ? page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith(`/steps/${encodeURIComponent(ch2)}/read`)) : null;
  await page.locator(`a.tree-step[data-step="${ch1}/quiz"]`).click();
  await waitStep(page, "quiz");
  if (readResp) assert.equal((await readResp).status(), 200, "read on tree navigation");
  else await page.waitForFunction(([jid, sid]) => JSON.parse(localStorage.getItem("sb.mock.jobs.v5") ?? "[]").find((j) => j.id === jid)?.readSteps?.includes(sid), [jobId, ch2]);
  await page.reload();
  await waitStep(page, "quiz");
  if (!(await page.locator(".tree-col").count())) { await page.locator(".lhead .icon-btn").first().click(); await page.locator(".drawer .tree").waitFor(); }
  await page.locator(`a.tree-step.is-done[data-step="${ch2}"]`).waitFor();
  await shot(page, `${name}-4c-tree-nav-read`);
  // back to chapter 2 and leave again with 이전: no second request for the same step
  await page.locator(`a.tree-step[data-step="${ch2}"]`).click();
  await waitStep(page, "content");
  assert.match(await page.locator(".r-intro").innerText(), /먼저 읽을 장/);
  // chapter links arrive as #step/<chapterId>/content with the chapter title; no published-file links are drawn
  assert.equal(await page.locator('.r-intro a[href="#step/chapter-1/content"]').innerText(), "REST API의 리소스");
  assert.equal(await page.locator('.reading a[href$=".md"]').count(), 0, "no ./x.md links");
  assert.doesNotMatch(await page.locator(".reading").innerText(), /목표:/);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, `${name}-4d-chapter-intro`);
  // The first link uses the chapter title. The unresolved link keeps its instruction as plain text.
  const secLink = page.locator('.r-section a[href="#step/chapter-1/content"]');
  assert.equal(await secLink.count(), 1, "one section step link");
  assert.equal(await secLink.innerText(), "REST API의 리소스");
  const instruction = "추가로 연습할 질문을 하나 적어 보세요";
  const plain = page.locator(".r-section p", { hasText: instruction });
  assert.equal(await plain.count(), 1, "one practice paragraph");
  assert.equal(await plain.locator("a").filter({ hasText: instruction }).count(), 0, "unresolved instruction is plain text");
  assert.ok((await plain.innerText()).includes(`REST API의 리소스에서 배운 예를 떠올리고, ${instruction}.`));
  await plain.scrollIntoViewIfNeeded();
  await shot(page, `${name}-4e-section-link-plain`);
  await page.locator(".lhead").getByRole("button", { name: "이전" }).click();
  await waitStep(page, "exercise");
  await page.waitForTimeout(400);
  if (API === "http") assert.equal(readPosts(ch2).length, 1, "one read POST per step");
  // the intro's chapter link opens that chapter in the player
  await page.goto(url(`/learn/${encodeURIComponent(jobId)}/${encodeURIComponent(ch2)}`));
  await waitStep(page, "content");
  await page.locator('.r-intro a[href="#step/chapter-1/content"]').click();
  await waitStep(page, "content");
  assert.equal(idFromUrl(page), `${ch1}/content`, "intro link opens chapter 1");
  // the section body's link does the same
  await page.goto(url(`/learn/${encodeURIComponent(jobId)}/${encodeURIComponent(ch2)}`));
  await waitStep(page, "content");
  await page.locator('.r-section a[href="#step/chapter-1/content"]').click();
  await waitStep(page, "content");
  assert.equal(idFromUrl(page), `${ch1}/content`, "section link opens chapter 1");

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
  // beginner book without a vault: chapter 1 has intro "" -> no intro block; objectives still listed
  assert.equal(await page.locator(".reading .r-intro").count(), 0, "empty intro not drawn");
  assert.equal(await page.locator(".r-objectives li").count(), 2);
  await shot(page, `${name}-7b-lesson-no-intro`);

  /* tab hidden / closed: keepalive read only after 10 s visible in total (fixed fake clock; hidden time does not count) */
  const firstId = idFromUrl(page);
  // own context: the fake clock is per context; the mock store comes along in storageState
  const tab = await newPage(viewport, touch, await page.context().storageState());
  const T0 = Date.now();
  await tab.clock.setFixedTime(T0);
  await tab.goto(url(`/learn/${encodeURIComponent(r)}/${encodeURIComponent(firstId)}`));
  await waitStep(tab, "content");
  await tab.waitForTimeout(300);
  const setVisible = (v) => tab.evaluate((v) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => v });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => v === "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  }, v);
  const at = async (ms, v) => { await tab.clock.setFixedTime(T0 + ms); await setVisible(v); await tab.waitForTimeout(150); };
  const exitState = () => tab.evaluate(async ({ jid, api }) => ({
    log: JSON.parse(sessionStorage.getItem("e2e.keepalive") ?? "[]"),
    read: api === "http"
      ? (await (await fetch(`/api/jobs/${encodeURIComponent(jid)}/progress`)).json()).readSteps
      : JSON.parse(localStorage.getItem("sb.mock.jobs.v5") ?? "[]").find((j) => j.id === jid)?.readSteps ?? [],
  }), { jid: r, api: API });
  const one = API === "http" ? [`POST /api/jobs/${encodeURIComponent(r)}/steps/${encodeURIComponent(firstId)}/read`] : [];
  await at(5000, "hidden");                       // 5 s visible
  assert.deepEqual(await exitState(), { log: [], read: [] }, "hidden before 10 s: no read");
  await at(60000, "visible");                     // 55 s hidden: not counted
  await at(64000, "hidden");                      // 9 s visible
  assert.deepEqual(await exitState(), { log: [], read: [] }, "hidden time is not counted");
  await at(70000, "visible");
  await at(72000, "hidden");                      // 11 s visible -> one keepalive read
  assert.deepEqual(await exitState(), { log: one, read: [firstId] }, "10 s visible: one read");
  await at(80000, "visible");
  await at(95000, "hidden");
  await tab.reload();                             // pagehide as well
  await waitStep(tab, "content");
  assert.deepEqual(await exitState(), { log: one, read: [firstId] }, "sent once per step");
  await tab.goto(url(`/learn/${encodeURIComponent(r)}/${encodeURIComponent(firstId.replace("/content", "/quiz"))}`));
  await waitStep(tab, "quiz");
  if (!(await tab.locator(".tree-col").count())) { await tab.locator(".lhead .icon-btn").first().click(); await tab.locator(".drawer .tree").waitFor(); }
  await tab.locator(`a.tree-step.is-done[data-step="${firstId}"]`).waitFor();
  await shot(tab, `${name}-7c-hidden-10s-read`);
  await tab.context().close();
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
