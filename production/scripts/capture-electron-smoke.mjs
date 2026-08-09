import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { _electron as electron } from "@playwright/test";

const root = process.cwd();
const artifacts = resolve(root, "../artifacts");
const temporaryRoot = await mkdtemp(join(tmpdir(), "study-builder-electron-smoke-"));
const workspace = join(temporaryRoot, "workspace");
const userData = join(temporaryRoot, "user-data");
const videoDirectory = join(temporaryRoot, "video");
const screenshot = join(artifacts, "smoke-test.png");
const videoOutput = join(artifacts, "smoke-test.webm");

await mkdir(workspace, { recursive: true });
await mkdir(userData, { recursive: true });
await mkdir(videoDirectory, { recursive: true });
await mkdir(artifacts, { recursive: true });
await writeFile(join(workspace, "README.md"), "# Production smoke workspace\n\nThis is a real filesystem fixture for the Electron smoke test.\n");
await writeFile(
  join(userData, "production-workspace.json"),
  `${JSON.stringify({ schemaVersion: 1, path: workspace }, null, 2)}\n`,
);

let electronApp;
let page;
try {
  electronApp = await electron.launch({
    executablePath: join(root, "node_modules/electron/dist/electron"),
    args: [`--user-data-dir=${userData}`, root],
    cwd: root,
    recordVideo: { dir: videoDirectory, size: { width: 1440, height: 900 } },
  });
  page = await electronApp.firstWindow();
  await electronApp.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.setContentSize(1440, 900);
  });
  await page.waitForSelector("#tree .entry", { timeout: 30000 });
  if ((await page.locator("#workspace-name").textContent()) !== "workspace") {
    throw new Error("Electron smoke did not restore the seeded workspace");
  }
  const video = page.video();
  if (video === null) throw new Error("Electron Playwright video recording is unavailable");

  await page.getByRole("button", { name: "Start" }).click();
  await page.locator("#terminal-input").fill("pwd");
  await page.locator("#terminal-input").press("Enter");
  await page.waitForTimeout(1000);
  await page.screenshot({ path: screenshot });
  await page.waitForTimeout(10000);
  await electronApp.close();
  await video.saveAs(videoOutput);
} finally {
  if (electronApp !== undefined) await electronApp.close().catch(() => undefined);
  await rm(temporaryRoot, { recursive: true, force: true });
}

const png = await readFile(screenshot);
if (png.toString("ascii", 1, 4) !== "PNG") throw new Error("Smoke screenshot is not a PNG");
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
const screenshotBytes = (await stat(screenshot)).size;
const videoBytes = (await stat(videoOutput)).size;
const videos = await readdir(artifacts);
if (screenshotBytes === 0 || videoBytes === 0 || !videos.includes("smoke-test.webm")) {
  throw new Error("Smoke artifacts must be non-empty and present");
}
if (width !== 1440 || height !== 900) throw new Error(`Unexpected screenshot size: ${width}x${height}`);
console.log(JSON.stringify({ screenshot, video: videoOutput, screenshotBytes, videoBytes, width, height }, null, 2));
