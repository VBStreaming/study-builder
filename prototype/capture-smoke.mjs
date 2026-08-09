import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const out = '/home/hermes/projects/study-builder/artifacts';
fs.mkdirSync(out, { recursive: true });
const videoDir = path.join(out, 'video-tmp');
fs.rmSync(videoDir, { recursive: true, force: true });
fs.mkdirSync(videoDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, recordVideo: { dir: videoDir, size: { width: 1440, height: 900 } } });
const page = await context.newPage();
const checks = [];
try {
  const response = await page.goto('http://127.0.0.1:4173', { waitUntil: 'networkidle', timeout: 30000 });
  checks.push(`HTTP ${response?.status() ?? 'unknown'}`);
  await page.screenshot({ path: path.join(out, 'smoke-test.png') });
  checks.push(`title=${await page.title()}`);
  checks.push(`bodyText=${(await page.locator('body').innerText()).slice(0, 180).replace(/\\s+/g, ' ')}`);
  await page.waitForTimeout(10000);
} finally {
  await page.close();
  await context.close();
  await browser.close();
}
const videos = fs.readdirSync(videoDir).filter(f => f.endsWith('.webm'));
if (videos[0]) fs.renameSync(path.join(videoDir, videos[0]), path.join(out, 'smoke-test.webm'));
fs.rmSync(videoDir, { recursive: true, force: true });
const screenshotSize = fs.statSync(path.join(out, 'smoke-test.png')).size;
const videoSize = fs.statSync(path.join(out, 'smoke-test.webm')).size;
if (screenshotSize === 0 || videoSize === 0) throw new Error('Smoke artifacts must be non-empty');
console.log(JSON.stringify({ checks, screenshot: path.join(out, 'smoke-test.png'), video: path.join(out, 'smoke-test.webm') }, null, 2));
