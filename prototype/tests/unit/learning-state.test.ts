import { describe, expect, it } from "vitest";
import {
  createLearningState,
  transitionLearningState,
} from "../../src/state/learning-state.js";

describe("learning state transitions", () => {
  it("opens learning mode in guide focus", () => {
    expect(createLearningState().focus).toBe("guide");
  });

  it.each([
    {
      name: "prepares a detected environment",
      events: ["DETECT_ENVIRONMENT", "PREPARE_ENVIRONMENT", "ENVIRONMENT_READY"],
      expected: { environment: "ready" },
    },
    {
      name: "runs a command only after approval and records failure",
      events: ["REQUEST_RUN", "APPROVE_RUN", "RUN_FAILED"],
      expected: { run: "failed" },
    },
    {
      name: "applies a confirmed diff to a dirty buffer before a separate save",
      events: [
        "REQUEST_RUN",
        "APPROVE_RUN",
        "RUN_FAILED",
        "OPEN_AGENT_SUMMARY",
        "START_ASSISTANT",
        "SHOW_AGENT_HINT",
        "REVIEW_DIFF",
        "APPLY_DIFF",
        "SAVE_EDITOR",
      ],
      expected: { agent: "applied", editorBuffer: "clean" },
    },
    {
      name: "saves a note only after its preview",
      events: [
        "REQUEST_RUN",
        "APPROVE_RUN",
        "RUN_PASSED",
        "OPEN_NOTE_PREVIEW",
        "SAVE_NOTE",
      ],
      expected: { note: "saved" },
    },
    {
      name: "supports every documented focus mode",
      events: ["FOCUS_CODE", "FOCUS_GUIDE", "FOCUS_BALANCED"],
      expected: { focus: "balanced" },
    },
  ])("$name", ({ events, expected }) => {
    // Given: the canonical initial learning state.
    let state = createLearningState();

    // When: the documented event sequence is applied.
    for (const type of events) {
      const result = transitionLearningState(state, { type });
      expect(result.ok).toBe(true);
      if (result.ok) state = result.state;
    }

    // Then: the explicit state records the observable outcome.
    expect(state).toMatchObject(expected);
  });

  it.each([
    {
      name: "idle cannot skip directly to passed",
      state: createLearningState(),
      event: "RUN_PASSED",
    },
    {
      name: "a failed run cannot apply an unreviewed diff",
      state: { ...createLearningState(), run: "failed" },
      event: "APPLY_DIFF",
    },
    {
      name: "an applied buffer cannot be persisted through a diff effect",
      state: {
        ...createLearningState(),
        agent: "applied",
        editorBuffer: "dirty",
      },
      event: "PERSIST_DIFF",
    },
    {
      name: "a note cannot mutate the wiki before preview approval",
      state: createLearningState(),
      event: "SAVE_NOTE",
    },
  ])("blocks $name", ({ state, event }) => {
    // Given: a state immediately before a forbidden approval skip.
    const before = structuredClone(state);

    // When: the direct effect is requested.
    const result = transitionLearningState(state, { type: event });

    // Then: the transition is rejected without changing state.
    expect(result).toEqual({
      ok: false,
      reason: "invalid-transition",
      state: before,
    });
  });

  it("requires confirmation before destructive workspace navigation", () => {
    // Given: every navigation-sensitive capability is active.
    const state = {
      ...createLearningState(),
      workspace: "learning",
      editorBuffer: "dirty",
      terminal: "active",
      assistant: "streaming",
      run: "running",
      agent: "hint",
    };

    // When: a mode change is requested without confirmation.
    const blocked = transitionLearningState(state, {
      type: "OPEN_WORKSPACE",
      mode: "wiki",
    });

    // Then: it reports only the capabilities that require cleanup.
    expect(blocked).toEqual({
      ok: false,
      reason: "confirmation-required",
      cleanup: ["editor", "terminal", "assistant"],
      state,
    });

    // When: the same transition is explicitly confirmed.
    const confirmed = transitionLearningState(state, {
      type: "OPEN_WORKSPACE",
      mode: "wiki",
      confirmed: true,
    });

    // Then: affected capabilities reset and unrelated state is preserved.
    expect(confirmed).toEqual({
      ok: true,
      state: {
        ...state,
        workspace: "wiki",
        editorBuffer: "clean",
        terminal: "inactive",
        assistant: "inactive",
        run: "idle",
        agent: "closed",
      },
    });
  });
});
