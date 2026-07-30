import type { BrowserWindowConstructorOptions } from "electron";

export type WindowChromeOptions = Pick<
  BrowserWindowConstructorOptions,
  "titleBarStyle" | "trafficLightPosition" | "titleBarOverlay"
>;

export function createWindowChromeOptions(
  platform: NodeJS.Platform,
): WindowChromeOptions {
  if (platform === "darwin") {
    return {
      titleBarStyle: "hiddenInset",
      trafficLightPosition: { x: 16, y: 17 },
    };
  }
  return {
    titleBarStyle: "hidden",
    titleBarOverlay: {
      color: "#f7f8f6",
      symbolColor: "#4e5651",
      height: 48,
    },
  };
}
