const initialState = {
  workspace: "wiki",
  document: "read",
  environment: "empty",
  run: "idle",
  agent: "closed",
  focus: "balanced",
  editorBuffer: "clean",
  wikiBuffer: "clean",
  terminal: "inactive",
  assistant: "inactive",
  note: "closed",
};

export function createLearningState() {
  return { ...initialState };
}

function accepted(state, patch) {
  return { ok: true, state: { ...state, ...patch } };
}

function rejected(state) {
  return { ok: false, reason: "invalid-transition", state };
}

export function transitionLearningState(state, event) {
  switch (event.type) {
    case "RESTORE_DURABLE_STATE":
      return accepted(state, {
        workspace: event.workspace,
        run: event.run,
      });
    case "OPEN_WORKSPACE": {
      if (event.mode !== "wiki" && event.mode !== "learning") {
        return rejected(state);
      }
      if (event.mode === state.workspace && event.navigation !== true) {
        return accepted(state, {});
      }
      const cleanup = [
        ...(state.editorBuffer === "dirty" || state.wikiBuffer === "dirty"
          ? ["editor"]
          : []),
        ...(state.terminal === "active" ? ["terminal"] : []),
        ...(state.assistant === "streaming" ? ["assistant"] : []),
      ];
      if (cleanup.length > 0 && event.confirmed !== true) {
        return {
          ok: false,
          reason: "confirmation-required",
          cleanup,
          state,
        };
      }
      return accepted(state, {
        workspace: event.mode,
        ...(cleanup.includes("editor") ? { editorBuffer: "clean" } : {}),
        ...(cleanup.includes("editor") ? { wikiBuffer: "clean" } : {}),
        ...(cleanup.includes("terminal")
          ? { terminal: "inactive", run: "idle" }
          : {}),
        ...(cleanup.includes("assistant")
          ? { assistant: "inactive", agent: "closed" }
          : {}),
      });
    }
    case "READ_DOCUMENT":
      return accepted(state, { document: "read" });
    case "EDIT_DOCUMENT":
      return accepted(state, { document: "edit" });
    case "DETECT_ENVIRONMENT":
      return state.environment === "empty" || state.environment === "error"
        ? accepted(state, { environment: "detected" })
        : rejected(state);
    case "PREPARE_ENVIRONMENT":
      return state.environment === "detected" || state.environment === "error"
        ? accepted(state, { environment: "preparing" })
        : rejected(state);
    case "ENVIRONMENT_READY":
      return state.environment === "preparing"
        ? accepted(state, { environment: "ready" })
        : rejected(state);
    case "ENVIRONMENT_ERROR":
      return state.environment === "preparing"
        ? accepted(state, { environment: "error" })
        : rejected(state);
    case "RESET_ENVIRONMENT":
      return accepted(state, { environment: "empty" });
    case "OPEN_TERMINAL":
      return state.terminal === "inactive"
        ? accepted(state, { terminal: "active" })
        : accepted(state, {});
    case "CLOSE_TERMINAL":
      return accepted(state, { terminal: "inactive" });
    case "REQUEST_RUN":
      return state.editorBuffer === "clean" &&
        (state.run === "idle" ||
          state.run === "failed" ||
          state.run === "passed")
        ? accepted(state, { run: "awaitingApproval" })
        : rejected(state);
    case "APPROVE_RUN":
      return state.run === "awaitingApproval"
        ? accepted(state, { run: "running", terminal: "active" })
        : rejected(state);
    case "RUN_FAILED":
      return state.run === "running"
        ? accepted(state, { run: "failed", terminal: "inactive" })
        : rejected(state);
    case "RUN_PASSED":
      return state.run === "running"
        ? accepted(state, { run: "passed", terminal: "inactive" })
        : rejected(state);
    case "CANCEL_RUN":
      return state.run === "awaitingApproval" || state.run === "running"
        ? accepted(state, { run: "idle", terminal: "inactive" })
        : rejected(state);
    case "RESET_RUN":
      return accepted(state, { run: "idle", terminal: "inactive" });
    case "OPEN_AGENT_SUMMARY":
      return state.agent === "closed"
        ? accepted(state, { agent: "summary" })
        : rejected(state);
    case "START_ASSISTANT":
      return state.agent !== "closed" && state.assistant === "inactive"
        ? accepted(state, { assistant: "streaming", agent: "summary" })
        : rejected(state);
    case "SHOW_AGENT_HINT":
      return state.agent === "summary" && state.assistant === "streaming"
        ? accepted(state, { agent: "hint", assistant: "inactive" })
        : rejected(state);
    case "CANCEL_ASSISTANT":
      return state.assistant === "streaming"
        ? accepted(state, { assistant: "inactive" })
        : rejected(state);
    case "REVIEW_DIFF":
      return state.agent === "hint"
        ? accepted(state, { agent: "diffReview" })
        : rejected(state);
    case "RETURN_TO_HINT":
      return state.agent === "diffReview"
        ? accepted(state, { agent: "hint" })
        : rejected(state);
    case "APPLY_DIFF":
      return state.agent === "diffReview"
        ? accepted(state, { agent: "applied", editorBuffer: "dirty" })
        : rejected(state);
    case "CLOSE_AGENT":
      return accepted(state, { agent: "closed", assistant: "inactive" });
    case "EDIT_BUFFER":
      return accepted(state, { editorBuffer: "dirty" });
    case "SAVE_EDITOR":
      return state.editorBuffer === "dirty"
        ? accepted(state, { editorBuffer: "clean" })
        : rejected(state);
    case "EDIT_WIKI_BUFFER":
      return accepted(state, { wikiBuffer: "dirty" });
    case "SAVE_WIKI_DOCUMENT":
      return state.wikiBuffer === "dirty"
        ? accepted(state, { wikiBuffer: "clean" })
        : rejected(state);
    case "OPEN_NOTE_PREVIEW":
      return state.run === "passed" && state.editorBuffer === "clean"
        ? accepted(state, { note: "preview" })
        : rejected(state);
    case "CANCEL_NOTE":
      return state.note === "preview"
        ? accepted(state, { note: "closed" })
        : rejected(state);
    case "SAVE_NOTE":
      return state.note === "preview"
        ? accepted(state, { note: "saved" })
        : rejected(state);
    case "FOCUS_BALANCED":
      return accepted(state, { focus: "balanced" });
    case "FOCUS_CODE":
      return accepted(state, { focus: "code" });
    case "FOCUS_GUIDE":
      return accepted(state, { focus: "guide" });
    default:
      return rejected(state);
  }
}
