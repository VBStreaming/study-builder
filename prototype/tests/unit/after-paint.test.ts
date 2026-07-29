import { afterEach, describe, expect, it, vi } from "vitest";
import { afterNextPaint } from "../../src/utils/after-paint.js";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("afterNextPaint", () => {
  it("resolves only after two animation frames", async () => {
    // Given: a browser scheduler whose frames are advanced explicitly.
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal("window", {
      cancelAnimationFrame: vi.fn(),
      requestAnimationFrame: (callback: FrameRequestCallback) => {
        frames.push(callback);
        return frames.length;
      },
    });
    const pending = afterNextPaint(new AbortController().signal);

    // When: only the first pre-paint frame has run.
    frames.shift()?.(0);
    let resolved = false;
    void pending.then(() => {
      resolved = true;
    });
    await Promise.resolve();

    // Then: the promise waits until the following frame boundary.
    expect(resolved).toBe(false);
    frames.shift()?.(16);
    await expect(pending).resolves.toBe(true);
  });

  it("cancels the scheduled frame when the workspace request is aborted", async () => {
    // Given: a pending after-paint boundary owned by one workspace request.
    const frames: FrameRequestCallback[] = [];
    const cancelAnimationFrame = vi.fn();
    vi.stubGlobal("window", {
      cancelAnimationFrame,
      requestAnimationFrame: (callback: FrameRequestCallback) => {
        frames.push(callback);
        return 17;
      },
    });
    const controller = new AbortController();
    const pending = afterNextPaint(controller.signal);

    // When: a newer workspace request aborts the owner.
    frames.shift()?.(0);
    controller.abort();

    // Then: the old frame is cancelled and cannot report a stale paint.
    await expect(pending).resolves.toBe(false);
    expect(cancelAnimationFrame).toHaveBeenCalledWith(17);
  });
});
