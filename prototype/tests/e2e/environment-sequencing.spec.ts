import { chmod, mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { _electron as electron, expect, test } from "@playwright/test";
import type { Page, TestInfo } from "@playwright/test";
import { closeApp } from "./assistant-fixture";

const projectRoot = fileURLToPath(new URL("../..", import.meta.url));
const mainPath = join(projectRoot, "dist/electron/main.mjs");
const evidenceRoot = resolve(
  projectRoot,
  process.env["EVIDENCE_DIR"]
    ?? "../.omo/evidence/task-13-state-sequencing-fix",
);

async function createWorkspace(testInfo: TestInfo) {
  const workspace = testInfo.outputPath("workspace");
  await mkdir(workspace, { recursive: true });
  await writeFile(join(workspace, "PostController.java"), "class PostController {}\n");
  await writeFile(join(workspace, "gradlew"), "#!/bin/sh\nexit 0\n");
  await chmod(join(workspace, "gradlew"), 0o755);
  return workspace;
}

async function openLearning(page: Page) {
  await page.getByRole("button", { name: "위키로 이어보기" }).click();
  await page
    .getByRole("tablist", { name: "작업공간 모드" })
    .getByRole("tab", { name: "학습" })
    .click();
  await expect(page.getByTestId("practice-screen")).toBeVisible();
}

async function installEnvironmentObserver(page: Page) {
  await page.evaluate(() => {
    const strip = document.querySelector("[data-testid='learning-state-strip']");
    const button = document.querySelector("button[aria-label='새 파일']");
    if (!(strip instanceof HTMLElement) || !(button instanceof HTMLButtonElement)) {
      throw new Error("Environment state surface was not rendered");
    }
    const history: string[] = [];
    let started = false;
    let pendingObserved = false;
    strip.dataset["environmentHistory"] = "[]";
    strip.dataset["environmentCycleDone"] = "false";
    strip.dataset["workspaceCycleDone"] = "false";
    const recordEnvironment = () => {
      const value = strip.dataset["environmentState"];
      if (value === "empty") started = true;
      if (!started || !value) return;
      if (history.at(-1) !== value) history.push(value);
      strip.dataset["environmentHistory"] = JSON.stringify(history);
      if (value === "ready") {
        environmentObserver.disconnect();
        strip.dataset["environmentCycleDone"] = "true";
      }
    };
    const recordPending = () => {
      if (button.disabled) {
        pendingObserved = true;
        return;
      }
      if (pendingObserved) {
        pendingObserver.disconnect();
        strip.dataset["workspaceCycleDone"] = "true";
      }
    };
    const environmentObserver = new MutationObserver(recordEnvironment);
    const pendingObserver = new MutationObserver(recordPending);
    environmentObserver.observe(strip, {
      attributeFilter: ["data-environment-state"],
      attributes: true,
    });
    pendingObserver.observe(button, {
      attributeFilter: ["disabled"],
      attributes: true,
    });
    recordEnvironment();
    recordPending();
  });
}

async function readEnvironmentHistory(page: Page) {
  const strip = page.getByTestId("learning-state-strip");
  await expect(strip).toHaveAttribute("data-workspace-cycle-done", "true");
  await expect(strip).toHaveAttribute("data-environment-cycle-done", "true");
  return strip.getAttribute("data-environment-history");
}

test("renders one complete environment cycle during repeated fast workspace changes", async ({}, testInfo) => {
  // Given: a real Electron app whose workspace picker resolves immediately.
  const workspace = await createWorkspace(testInfo);
  const app = await electron.launch({
    args: [mainPath, `--user-data-dir=${testInfo.outputPath("user-data")}`],
    cwd: projectRoot,
    env: {
      ...process.env,
      NODE_ENV: "test",
      STUDY_BUILDER_TEST_WORKSPACE: workspace,
    },
  });
  const page = await app.firstWindow();
  const observedCycles: string[] = [];
  try {
    await openLearning(page);

    for (let cycle = 0; cycle < 6; cycle += 1) {
      // When: the workspace is repeatedly reconnected through a fast mocked picker.
      await installEnvironmentObserver(page);
      if (cycle === 0) {
        await page.evaluate(() => {
          const button = document.querySelector(
            "button[aria-label='작업공간 폴더 선택']",
          );
          if (!(button instanceof HTMLButtonElement)) {
            throw new Error("Workspace picker button was not rendered");
          }
          button.click();
          button.click();
        });
      } else {
        await page.getByRole("button", { name: "작업공간 폴더 선택" }).click();
      }

      // Then: only the newest request commits one visibly ordered cycle.
      const history = await readEnvironmentHistory(page);
      expect(history, `environment cycle ${cycle + 1}`).toBe(
        JSON.stringify(["empty", "detected", "preparing", "ready"]),
      );
      if (history !== null) observedCycles.push(history);
    }
    await mkdir(evidenceRoot, { recursive: true });
    await writeFile(
      join(evidenceRoot, "environment-cycles.json"),
      JSON.stringify({ observedCycles }, null, 2),
    );
    await page.screenshot({
      path: join(evidenceRoot, "environment-ready.png"),
      fullPage: true,
    });
  } finally {
    await closeApp(app);
  }
});
