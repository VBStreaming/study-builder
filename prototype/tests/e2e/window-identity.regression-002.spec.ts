import { expect, test } from "@playwright/test"
import { launchElectron } from "./helpers/electron-app.js"

test("uses one Study Builder identity in the desktop chrome", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo)

  try {
    await expect(fixture.page.getByText("Study Builder", { exact: true })).toHaveCount(0)
    await expect(fixture.page).toHaveTitle("Study Builder")
    await expect(
      fixture.app.evaluate(({ app }) => app.getName()),
    ).resolves.toBe("Study Builder")
  } finally {
    await fixture.close()
  }
})
