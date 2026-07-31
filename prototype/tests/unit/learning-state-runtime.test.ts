import { describe, expect, it } from "vitest";
import {
  createLearningState,
  transitionLearningState,
} from "../../src/state/learning-state.js";

describe("practice runtime learning state", () => {
  it("tracks an explicitly opened interactive terminal", () => {
    const opened = transitionLearningState(createLearningState(), {
      type: "OPEN_TERMINAL",
    });
    expect(opened.ok).toBe(true);
    if (!opened.ok) return;
    expect(opened.state.terminal).toBe("active");

    const closed = transitionLearningState(opened.state, {
      type: "CLOSE_TERMINAL",
    });
    expect(closed.ok).toBe(true);
    if (!closed.ok) return;
    expect(closed.state.terminal).toBe("inactive");
  });

  it("allows another approved question after an assistant answer", () => {
    const state = {
      ...createLearningState(),
      agent: "hint",
      assistant: "inactive",
    };
    const result = transitionLearningState(state, {
      type: "START_ASSISTANT",
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state).toMatchObject({
      agent: "summary",
      assistant: "streaming",
    });
  });
});
