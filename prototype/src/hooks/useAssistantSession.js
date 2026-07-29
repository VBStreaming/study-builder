import { useEffect, useRef, useState } from "react";
import { assistantService } from "../services/assistant-service.js";

export function useAssistantSession({
  file,
  setContent,
  terminalSummary,
}) {
  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState("summary");
  const [preview, setPreview] = useState(null);
  const [content, setResponseContent] = useState("");
  const [error, setError] = useState(null);
  const [proposal, setProposal] = useState(null);
  const requestRef = useRef(null);
  const fileRef = useRef(file);
  fileRef.current = file;

  useEffect(() => {
    const stopChunk = assistantService.onChunk((event) => {
      if (event.requestId !== requestRef.current) return;
      setResponseContent((current) => current + event.text);
    });
    const stopEnd = assistantService.onEnd((event) => {
      if (event.requestId !== requestRef.current) return;
      requestRef.current = null;
      if (event.outcome === "cancelled") {
        setStage("summary");
        return;
      }
      if (event.outcome === "failed") {
        setError("AI 응답을 완료하지 못했습니다. 제공자 설정을 확인해 주세요.");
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
    if (requestRef.current === null) return;
    void assistantService.cancel(requestRef.current);
    requestRef.current = null;
    setStage("summary");
  }, [file?.relativePath]);

  const findCause = async () => {
    setOpen(true);
    setResponseContent("");
    setProposal(null);
    setError(null);
    if (file === null) {
      setError("도움을 받을 텍스트 파일을 먼저 선택해 주세요.");
      setStage("error");
      return;
    }
    setStage("loadingPreview");
    try {
      const nextPreview = await assistantService.preview({
        relativePath: file.relativePath,
        question: "현재 테스트 실패 원인과 다음 수정 단계를 설명해 주세요.",
        page: "04-2. Controller에서 요청 받기",
        step: "POST /posts 구현",
        terminalSummary,
      });
      setPreview(nextPreview);
      setStage("preview");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "문맥을 확인하지 못했습니다.");
      setStage("error");
    }
  };

  const start = async () => {
    if (preview === null) return;
    setResponseContent("");
    setError(null);
    setStage("streaming");
    try {
      const started = await assistantService.start(preview.previewToken);
      requestRef.current = started.requestId;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "AI 요청을 시작하지 못했습니다.");
      setStage("error");
    }
  };

  const cancel = () => {
    if (requestRef.current !== null) {
      void assistantService.cancel(requestRef.current);
    }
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
    content,
    error,
    proposal,
    findCause,
    start,
    cancel,
    apply,
    close: () => {
      cancel();
      setOpen(false);
    },
    review: () => setStage("diff"),
    cancelReview: () => setStage("complete"),
  };
}
