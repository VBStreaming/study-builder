import { describe, expect, it } from "vitest"
import { createWindowChromeOptions } from "../../electron/window-chrome.js"

describe("native window chrome integration", () => {
  it("keeps macOS traffic lights while rendering the title bar in the renderer", () => {
    expect(createWindowChromeOptions("darwin")).toEqual({
      titleBarStyle: "hiddenInset",
      trafficLightPosition: { x: 16, y: 17 },
    })
  })

  it.each(["linux", "win32"] as const)(
    "uses the native window-control overlay on %s",
    (platform) => {
      expect(createWindowChromeOptions(platform)).toEqual({
        titleBarStyle: "hidden",
        titleBarOverlay: {
          color: "#f7f8f6",
          symbolColor: "#4e5651",
          height: 48,
        },
      })
    },
  )
})
