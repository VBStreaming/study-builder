import { readFile } from "node:fs/promises"
import { join } from "node:path"
import { expect, test } from "@playwright/test"
import { launchElectron } from "./helpers/electron-app.js"

test("creates the real Studymate project without completing chapters by navigation", async ({}, testInfo) => {
  test.setTimeout(60_000)
  const fixture = await launchElectron(testInfo)

  try {
    await fixture.page.getByRole("button", { name: "학습 모드 열기" }).click()
    await fixture.page.getByRole("button", { name: "작업공간 폴더 선택" }).click()
    await expect(
      fixture.page.getByRole("button", { name: "Spring Boot 환경 만들기" }),
    ).toBeVisible()

    fixture.page.once("dialog", (dialog) => dialog.accept())
    await fixture.page.getByRole("button", { name: "Spring Boot 환경 만들기" }).click()
    await expect(fixture.page.getByText("환경 준비됨").first()).toBeVisible()
    await expect(
      fixture.page.getByRole("button", { name: /StudymateApplication\.java/u }).first(),
    ).toBeVisible()

    const application = await readFile(
      join(
        fixture.workspace,
        "src/main/java/com/ducami/studymate/StudymateApplication.java",
      ),
      "utf8",
    )
    expect(application).toContain("@SpringBootApplication")
    await expect(
      readFile(
        join(
          fixture.workspace,
          "src/main/java/com/ducami/studymate/domain/study/controller/StudyController.java",
        ),
        "utf8",
      ),
    ).rejects.toMatchObject({ code: "ENOENT" })

    await fixture.page.getByRole("button", { name: "닫기", exact: true }).click()
    await fixture.page.getByRole("button", { name: /03\. Study 생성·수정·삭제/u }).click()
    await expect(
      fixture.page.getByRole("heading", { name: "Study 생성·수정·삭제" }),
    ).toBeVisible()
    await fixture.page.getByRole("button", { name: "홈으로" }).click()
    await expect(
      fixture.page.getByRole("progressbar", {
        name: "SpringBoot를 이용한 백엔드 서비스 만들기 진행률",
      }).first(),
    ).toHaveAttribute("aria-valuenow", "0")
  } finally {
    await fixture.close()
  }
})
