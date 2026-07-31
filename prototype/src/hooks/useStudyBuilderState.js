import { useCallback, useEffect, useRef, useState } from "react";
import { appService } from "../services/app-service.js";

export function useStudyBuilderState() {
  const revisionRef = useRef(0);
  const positionQueueRef = useRef(Promise.resolve());
  const [model, setModel] = useState({
    status: "loading",
    error: null,
    operation: "idle",
    revision: 0,
    state: null,
    documents: [],
    document: null,
  });

  const load = useCallback(async () => {
    setModel((current) => ({ ...current, status: "loading", error: null }));
    try {
      const current = await appService.getState();
      const documents = await appService.listDocuments(current.state.book);
      const selected =
        documents.find((item) => item.id === current.state.page) ?? documents[0];
      const document = selected
        ? (await appService.getDocument(selected.id)).document
        : null;
      revisionRef.current = current.revision;
      setModel({
        status: "ready",
        error: null,
        operation: "idle",
        revision: current.revision,
        state: current.state,
        documents,
        document,
      });
    } catch (error) {
      setModel((current) => ({
        ...current,
        status: "error",
        error: error instanceof Error ? error.message : "저장 데이터를 불러오지 못했습니다.",
      }));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const fail = useCallback((error) => {
    setModel((current) => ({
      ...current,
      operation: "failure",
      error: error instanceof Error ? error.message : "변경 내용을 저장하지 못했습니다.",
    }));
    return null;
  }, []);

  const updatePosition = useCallback(
    (patch) => {
      const update = async () => {
        setModel((current) => ({ ...current, operation: "pending", error: null }));
        try {
          const result = await appService.updateState(revisionRef.current, patch);
          revisionRef.current = result.revision;
          setModel((current) => ({
            ...current,
            operation: "success",
            revision: result.revision,
            state: result.state,
          }));
          return result;
        } catch (error) {
          return fail(error);
        }
      };
      const queued = positionQueueRef.current.then(update, update);
      positionQueueRef.current = queued.then(() => undefined, () => undefined);
      return queued;
    },
    [fail],
  );

  const open = useCallback(
    async (screen, book = model.state?.book, page = model.state?.page, statePatch = {}) => {
      if (!book || !page) return null;
      const mode =
        screen === "practice" ? "practice" : screen === "home" ? "home" : "wiki";
      const position = await updatePosition({ screen, book, page, mode, ...statePatch });
      if (!position || screen === "home") return position;
      try {
        const documents = await appService.listDocuments(book);
        const selected = documents.find((item) => item.id === page) ?? documents[0];
        const document = selected
          ? (await appService.getDocument(selected.id)).document
          : null;
        setModel((current) => ({ ...current, documents, document }));
        return position;
      } catch (error) {
        return fail(error);
      }
    },
    [fail, model.state, updatePosition],
  );

  const selectDocument = useCallback(
    async (documentId) => {
      setModel((current) => ({ ...current, operation: "pending", error: null }));
      try {
        const selected = await appService.getDocument(documentId);
        const position = await appService.updateState(selected.revision, {
          page: documentId,
        });
        revisionRef.current = position.revision;
        setModel((current) => ({
          ...current,
          operation: "success",
          revision: position.revision,
          state: position.state,
          document: selected.document,
        }));
        return selected.document;
      } catch (error) {
        return fail(error);
      }
    },
    [fail],
  );

  const createDocument = useCallback(
    async (
      title = "새 문서",
      blocks = [{ id: crypto.randomUUID(), type: "paragraph", content: "" }],
    ) => {
      setModel((current) => ({ ...current, operation: "pending", error: null }));
      try {
        const created = await appService.createDocument(
          model.state.book,
          title,
          blocks,
        );
        const position = await appService.updateState(created.revision, {
          page: created.document.id,
        });
        revisionRef.current = position.revision;
        setModel((current) => ({
          ...current,
          operation: "success",
          revision: position.revision,
          state: position.state,
          documents: [
            ...current.documents,
            {
              id: created.document.id,
              bookId: created.document.bookId,
              title: created.document.title,
            },
          ],
          document: created.document,
        }));
        return created.document;
      } catch (error) {
        return fail(error);
      }
    },
    [fail, model.state],
  );

  const saveDocument = useCallback(
    async (title, blocks) => {
      setModel((current) => ({ ...current, operation: "pending", error: null }));
      try {
        const saved = await appService.updateDocument(
          model.document.id,
          model.revision,
          title,
          blocks,
        );
        revisionRef.current = saved.revision;
        setModel((current) => ({
          ...current,
          operation: "success",
          revision: saved.revision,
          document: saved.document,
          documents: current.documents.map((item) =>
            item.id === saved.document.id ? { ...item, title } : item,
          ),
        }));
        return saved.document;
      } catch (error) {
        return fail(error);
      }
    },
    [fail, model.document, model.revision],
  );

  const removeDocument = useCallback(async () => {
    setModel((current) => ({ ...current, operation: "pending", error: null }));
    try {
      const removedId = model.document.id;
      await appService.removeDocument(removedId, model.revision);
      let current = await appService.getState();
      const documents = await appService.listDocuments(model.state.book);
      const selected = documents[0];
      const document = selected
        ? (await appService.getDocument(selected.id)).document
        : null;
      if (selected && current.state.page !== selected.id) {
        current = await appService.updateState(current.revision, {
          page: selected.id,
        });
      } else if (!selected) {
        current = await appService.updateState(current.revision, {
          screen: "home",
          mode: "home",
        });
      }
      setModel((previous) => ({
        ...previous,
        operation: "success",
        revision: current.revision,
        state: current.state,
        documents,
        document,
      }));
      revisionRef.current = current.revision;
      return { removedId, document };
    } catch (error) {
      return fail(error);
    }
  }, [fail, model.document, model.revision, model.state]);

  const savePracticeNote = useCallback(async (note, runSummary) => {
    setModel((current) => ({ ...current, operation: "pending", error: null }));
    try {
      const anchorId = model.document?.blocks.at(-1)?.id;
      if (!anchorId) throw new Error("노트를 저장할 문서 위치가 없습니다.");
      const saved = await appService.savePracticeNote(
        model.document.id,
        model.revision,
        anchorId,
        note,
        runSummary,
      );
      const position = await appService.updateState(saved.revision, {
        screen: "spring-wiki",
        mode: "wiki",
      });
      revisionRef.current = position.revision;
      setModel((current) => ({
        ...current,
        operation: "success",
        revision: position.revision,
        state: position.state,
        document: saved.document,
      }));
      return saved.document;
    } catch (error) {
      return fail(error);
    }
  }, [fail, model.document, model.revision]);

  return {
    ...model,
    load,
    open,
    updatePosition,
    selectDocument,
    createDocument,
    saveDocument,
    removeDocument,
    savePracticeNote,
  };
}
