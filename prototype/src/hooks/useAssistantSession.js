import { useEffect, useMemo, useRef, useState } from "react";
import { assistantService } from "../services/assistant-service.js";
import {
  contextSummary,
  relatedContextPaths,
} from "../practice/assistant-context.js";

const GENERIC_QUESTION =
  "현재 파일과 관련 파일의 역할을 연결해서 설명하고, 다음 구현 순서를 알려주세요.";
const FAILURE_QUESTION =
  "현재 코드와 테스트 또는 터미널 결과를 함께 보고 실패 원인, 관련 코드 위치, 다음 수정 순서를 설명해 주세요.";

export function useAssistantSession({
  file,
  setContent,
  terminalSummary,
  page,
  step,
  entries = [],
  stepFile = "",
}) {
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState("summary");
  const [preview, setPreview] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState(null);
  const [proposal, setProposal] = useState(null);
  const [includeTerminal, setIncludeTerminal] = useState(true);
  const requestRef = useRef(null);
  const preparedQuestionRef = useRef("");
  const activeAssistantIdRef = useRef(null);
  const fileRef = useRef(file);
  fileRef.current = file;

  const relatedPaths = useMemo(
    () => relatedContextPaths(entries, file?.relativePath, stepFile),
    [entries, file?.relativePath, stepFile],
  );

  useEffect(() => {
    const stopChunk = assistantService.onChunk((event) => {
      if (event.requestId !== requestRef.current) return;
      const assistantId = activeAssistantIdRef.current;
      if (assistantId === null) return;
      setMessages((current) =>
        current.map((message) =>
          message.id === assistantId
            ? { ...message, content: message.content + event.text }
            : message,
        ),
      );
    });

    const stopEnd = assistantService.onEnd((event) => {
      if (event.requestId !== requestRef.current) return;
      requestRef.current = null;
      activeAssistantIdRef.current = null;
      if (event.outcome === "cancelled") {
        setStage("complete");
        return;
      }
      if (event.outcome === "failed") {
        setError("AI 응답을 완료하지 못했습니다. 제공자 설정과 네트워크 상태를 확인해 주세요.");
        setStage("error");
        return;
      }
      const current = fileRef.current;
      setProposal(
        event.proposal
        && current?.relativePath === event.proposal.relativePath
        && current.revision === event.proposal.baseRevision
          ? event.proposal
          : null,
      );
      setStage("complete");
      setDraft("");
    });

    return () => {
      stopChunk();
      stopEnd();
      if (requestRef.current !== null) {
        void assistantService.cancel(requestRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (requestRef.current !== null) {
      void assistantService.cancel(requestRef.current);
      requestRef.current = null;
    }
    setPreview(null);
    setMessages([]);
    setDraft("");
    setProposal(null);
    setError(null);
    setStage("summary");
  }, [file?.relativePath]);

  const prepare = async (question = draft) => {
    const normalized = question.trim();
    setOpen(true);
    setProposal(null);
    setError(null);
    if (file === null) {
      setError("도움을 받을 텍스트 파일을 먼저 선택해 주세요.");
      setStage("error");
      return false;
    }
    if (file.content !== file.savedContent) {
      setError("AI가 최신 코드를 읽을 수 있도록 현재 파일을 먼저 저장해 주세요.");
      setStage("error");
      return false;
    }
    if (!normalized) {
      setError("질문을 입력해 주세요.");
      setStage("error");
      return false;
    }
    preparedQuestionRef.current = normalized;
    setDraft(normalized);
    setStage("loadingPreview");
    try {
      const nextPreview = await assistantService.preview({
        relativePath: file.relativePath,
        question: normalized,
        page,
        step,
        terminalSummary,
        includeTerminal,
        relatedPaths,
        history: messages,
      });
      setPreview(nextPreview);
      setStage("preview");
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "문맥을 확인하지 못했습니다.");
      setStage("error");
      return false;
    }
  };

  const invalidatePreview = () => {
    setPreview(null);
    preparedQuestionRef.current = "";
    if (stage === "preview") setStage("summary");
  };

  const changeDraft = (value) => {
    setDraft(value);
    if (preview !== null) invalidatePreview();
  };

  const changeIncludeTerminal = (value) => {
    setIncludeTerminal(value);
    if (preview !== null) invalidatePreview();
  };

  const findCause = async () => {
    const question = terminalSummary.trim() ? FAILURE_QUESTION : GENERIC_QUESTION;
    setDraft(question);
    return prepare(question);
  };

  const start = async () => {
    if (preview === null || !preparedQuestionRef.current) return false;
    const question = preparedQuestionRef.current;
    const userMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
    };
    const assistantMessage = {
      id: crypto.randomUUID(),
      role: "assistant",
      content: "",
    };
    activeAssistantIdRef.current = assistantMessage.id;
    setMessages((current) => [...current, userMessage, assistantMessage]);
    setError(null);
    setStage("streaming");
    const requestId = crypto.randomUUID();
    requestRef.current = requestId;
    try {
      await assistantService.start(preview.previewToken, requestId);
      return true;
    } catch (caught) {
      requestRef.current = null;
      activeAssistantIdRef.current = null;
      setMessages((current) => current.filter(
        (message) => message.id !== assistantMessage.id && message.id !== userMessage.id,
      ));
      setError(caught instanceof Error ? caught.message : "AI 요청을 시작하지 못했습니다.");
      setStage("error");
      return false;
    }
  };

  const cancel = () => {
    const assistantId = activeAssistantIdRef.current;
    if (requestRef.current !== null) {
      void assistantService.cancel(requestRef.current);
      requestRef.current = null;
    }
    activeAssistantIdRef.current = null;
    if (assistantId !== null) {
      setMessages((current) => current.filter(
        (message) => message.id !== assistantId || message.content.trim() !== "",
      ));
    }
    setStage("complete");
  };

  const apply = () => {
    if (
      file === null
      || proposal === null
      || file.relativePath !== proposal.relativePath
      || file.revision !== proposal.baseRevision
    ) {
      setError("현재 파일 또는 리비전이 달라 수정안을 적용하지 않았습니다.");
      setStage("error");
      return false;
    }
    setContent(proposal.replacement);
    setStage("applied");
    return true;
  };

  return {
    open,
    stage,
    preview,
    messages,
    draft,
    error,
    proposal,
    includeTerminal,
    relatedPaths,
    contextLabel: contextSummary(relatedPaths),
    openPanel: () => setOpen(true),
    setDraft: changeDraft,
    setIncludeTerminal: changeIncludeTerminal,
    findCause,
    prepare,
    start,
    cancel,
    apply,
    close: () => {
      cancel();
      setOpen(false);
    },
    review: () => setStage("diff"),
    cancelReview: () => setStage("complete"),
    resetConversation: () => {
      cancel();
      setMessages([]);
      setPreview(null);
      setProposal(null);
      setDraft("");
      setError(null);
      setStage("summary");
    },
  };
}
