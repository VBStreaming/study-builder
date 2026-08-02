import { expect, test } from "@playwright/test"
import {
  createElectronSandbox,
  launchElectron,
} from "./helpers/electron-app.js"
import { writeFile } from "node:fs/promises"
import { join } from "node:path"

test("reopens the last valid practice folder after app restart", async ({}, testInfo) => {
  const sandbox = await createElectronSandbox(testInfo)
  const first = await launchElectron(testInfo, { sandbox })

  try {
    await first.page.getByRole("button", { name: "학습 모드 열기" }).click()
    await first.page.getByRole("button", { name: "작업공간 폴더 선택" }).click()
    await expect(first.page.getByRole("button", { name: "실습 폴더 변경" })).toBeVisible()
  } finally {
    await first.close({ removeRoot: false })
  }

  const restarted = await launchElectron(testInfo, { sandbox })
  try {
    await expect(restarted.page.getByRole("button", { name: "실습 폴더 변경" })).toBeVisible()
    await expect(
      restarted.page.getByRole("heading", { name: "실습할 폴더를 먼저 선택하세요." }),
    ).toHaveCount(0)
  } finally {
    await restarted.close()
  }
})

test("clears stale workspace state when the remembered folder is gone", async ({}, testInfo) => {
  const sandbox = await createElectronSandbox(testInfo)
  const first = await launchElectron(testInfo, { sandbox })

  try {
    await first.page.getByRole("button", { name: "학습 모드 열기" }).click()
    await first.page.getByRole("button", { name: "작업공간 폴더 선택" }).click()
    await expect(first.page.getByRole("button", { name: "실습 폴더 변경" })).toBeVisible()
  } finally {
    await first.close({ removeRoot: false })
  }

  await writeFile(
    join(sandbox.userData, "study-builder", "recent-workspace.json"),
    JSON.stringify({ path: join(sandbox.root, "missing-workspace") }),
    "utf8",
  )
  const restarted = await launchElectron(testInfo, { sandbox })
  try {
    await expect(
      restarted.page.getByText("이전에 사용한 실습 폴더를 찾지 못했습니다. 폴더를 다시 선택해 주세요."),
    ).toBeVisible()
    await expect(restarted.page.getByRole("button", { name: "작업공간 폴더 선택" })).toBeVisible()
    const state = await restarted.page.evaluate(() => window.studyBuilder?.appState.get())
    expect(state?.ok && state.value.state["workspace"]).toBeNull()
  } finally {
    await restarted.close()
  }
})
