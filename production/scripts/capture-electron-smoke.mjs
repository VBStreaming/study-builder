import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { promisify } from "node:util";
import { _electron as electron } from "@playwright/test";

const execFileAsync = promisify(execFile);

const root = process.cwd();
const artifacts = resolve(root, "../artifacts");
const temporaryRoot = await mkdtemp(join(tmpdir(), "study-builder-electron-smoke-"));
const workspace = join(temporaryRoot, "workspace");
const userData = join(temporaryRoot, "user-data");
const videoDirectory = join(temporaryRoot, "video");
const screenshot = join(artifacts, "smoke-test.png");
const videoOutput = join(artifacts, "smoke-test.webm");

async function validateVideo(videoPath) {
  let stdout;
  try {
    ({ stdout } = await execFileAsync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=format_name,duration:stream=codec_type,width,height",
      "-of",
      "json",
      videoPath,
    ]));
  } catch (error) {
    if (error?.code === "ENOENT") throw new Error("ffprobe is required to validate the recorded WebM");
    const detail = error?.stderr?.trim() || error?.message || String(error);
    throw new Error(`ffprobe could not validate the recorded WebM: ${detail}`);
  }

  let metadata;
  try {
    metadata = JSON.parse(stdout);
  } catch (error) {
    throw new Error(`ffprobe returned invalid JSON: ${error.message}`);
  }
  if (!metadata.format?.format_name?.split(",").includes("webm")) {
    throw new Error(`Recorded video is not WebM: ${metadata.format?.format_name ?? "unknown format"}`);
  }
  const videoStream = metadata.streams?.find(({ codec_type }) => codec_type === "video");
  if (!videoStream) throw new Error("Recorded WebM has no video stream");
  if (videoStream.width !== 1440 || videoStream.height !== 900) {
    throw new Error(`Recorded WebM has unexpected dimensions: ${videoStream.width}x${videoStream.height}`);
  }
  const duration = Number(metadata.format?.duration);
  if (!Number.isFinite(duration) || duration < 10 || duration > 20) {
    throw new Error(`Recorded WebM duration must be between 10 and 20 seconds: ${metadata.format?.duration ?? "unknown"}`);
  }
  return { format: metadata.format.format_name, duration, width: videoStream.width, height: videoStream.height };
}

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

  const terminalOutput = page.locator("#terminal-output");
  await terminalOutput.waitFor({ state: "visible" });
  const outputBeforePwd = (await terminalOutput.textContent()) ?? "";
  await page.getByRole("button", { name: "Start" }).click();
  await page.locator("#terminal-input").fill("pwd");
  await page.locator("#terminal-input").press("Enter");
  await page.waitForFunction(
    ({ expected, previous }) => {
      const output = document.querySelector("#terminal-output")?.textContent ?? "";
      const appended = output.startsWith(previous) ? output.slice(previous.length) : output;
      return appended.replace(/\x1b\[[0-?]*[ -/]*[@-~]/g, "").includes(expected);
    },
    { expected: workspace, previous: outputBeforePwd },
  );
  await page.screenshot({ path: screenshot });
  await page.waitForTimeout(10000);
  await electronApp.close();
  await video.saveAs(videoOutput);
  await validateVideo(videoOutput);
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
