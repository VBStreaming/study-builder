import { describe, expect, it } from "vitest";
import { validateTerminalInput } from "../../electron/ipc/validate.js";

describe("terminal input validation", () => {
  it("accepts bounded input for an owned-session-shaped identifier", () => {
    expect(validateTerminalInput({
      sessionId: "session_01",
      data: "./gradlew tasks\r",
    })).toEqual({
      ok: true,
      value: {
        sessionId: "session_01",
        data: "./gradlew tasks\r",
      },
    });
  });

  it("rejects empty and oversized terminal input", () => {
    expect(validateTerminalInput({
      sessionId: "session_01",
      data: "",
    })).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
    expect(validateTerminalInput({
      sessionId: "session_01",
      data: "x".repeat(64 * 1_024 + 1),
    })).toMatchObject({ ok: false, error: { code: "INVALID_INPUT" } });
  });
});
