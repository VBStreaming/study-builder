import { expect, test } from "@playwright/test"
import { launchElectron } from "./helpers/electron-app.js"

test("keeps each library progress fill inside its own track", async ({}, testInfo) => {
  const fixture = await launchElectron(testInfo)

  try {
    const rows = fixture.page.locator(".book-progress")
    await expect(rows).toHaveCount(1)

    for (let index = 0; index < await rows.count(); index += 1) {
      const row = rows.nth(index)
      const track = row.locator(".book-progress-track")
      const fill = track.locator("i")
      const label = row.locator("small")
      const [trackBox, fillBox, labelBox, value] = await Promise.all([
        track.boundingBox(),
        fill.boundingBox(),
        label.boundingBox(),
        track.getAttribute("aria-valuenow"),
      ])

      expect(trackBox).not.toBeNull()
      expect(fillBox).not.toBeNull()
      expect(labelBox).not.toBeNull()
      expect(fillBox!.x + fillBox!.width).toBeLessThanOrEqual(trackBox!.x + trackBox!.width + 0.5)
      expect(trackBox!.x + trackBox!.width).toBeLessThan(labelBox!.x)
      expect(fillBox!.width / trackBox!.width).toBeCloseTo(Number(value) / 100, 1)
    }
  } finally {
    await fixture.close()
  }
})
