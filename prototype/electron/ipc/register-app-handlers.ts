import { failure, type IpcResult } from "./errors.js";
import type { InvokeMember, ServiceHandler } from "./register-handlers.js";
import {
  validateAppStateUpdate,
  validateWikiCreate,
  validateWikiGet,
  validateWikiList,
  validateWikiPracticeNote,
  validateWikiRemove,
  validateWikiUpdate,
} from "./validate.js";
import {
  isAppStatePatch,
  type AppRepository,
} from "../storage/app-repository.js";

type AppMember =
  | "appState.get"
  | "appState.update"
  | "wiki.list"
  | "wiki.get"
  | "wiki.create"
  | "wiki.update"
  | "wiki.remove"
  | "wiki.savePracticeNote";

export type AppHandlers = Pick<
  Readonly<Record<InvokeMember, ServiceHandler>>,
  AppMember
>;

function success<T>(value: T): IpcResult<T> {
  return { ok: true, value };
}

export function createAppHandlers(repository: AppRepository): AppHandlers {
  return {
    "appState.get": async () => success(await repository.getAppState()),
    "appState.update": async (input) => {
      const parsed = validateAppStateUpdate(input);
      if (!parsed.ok || !isAppStatePatch(parsed.value.patch)) {
        return failure("INVALID_INPUT");
      }
      return success(
        await repository.updateAppState(
          parsed.value.expectedRevision,
          parsed.value.patch,
        ),
      );
    },
    "wiki.list": async (input) => {
      const parsed = validateWikiList(input);
      if (!parsed.ok) return failure("INVALID_INPUT");
      return success(await repository.listWikiDocuments(parsed.value.bookId));
    },
    "wiki.get": async (input) => {
      const parsed = validateWikiGet(input);
      if (!parsed.ok) return failure("INVALID_INPUT");
      return success(await repository.getWikiDocument(parsed.value.documentId));
    },
    "wiki.create": async (input) => {
      const parsed = validateWikiCreate(input);
      if (!parsed.ok) return failure("INVALID_INPUT");
      return success(await repository.createWikiDocument(parsed.value));
    },
    "wiki.update": async (input) => {
      const parsed = validateWikiUpdate(input);
      if (!parsed.ok) return failure("INVALID_INPUT");
      return success(await repository.updateWikiDocument(parsed.value));
    },
    "wiki.remove": async (input) => {
      const parsed = validateWikiRemove(input);
      if (!parsed.ok) return failure("INVALID_INPUT");
      return success(await repository.removeWikiDocument(parsed.value));
    },
    "wiki.savePracticeNote": async (input) => {
      const parsed = validateWikiPracticeNote(input);
      if (!parsed.ok) return failure("INVALID_INPUT");
      return success(await repository.savePracticeNote(parsed.value));
    },
  };
}
