import { Check, Copy } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  codeLanguageLabel,
  highlightCode,
  normalizeCodeLanguage,
} from "./syntax-highlighting.js";

async function writeClipboard(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const textarea = globalThis.document.createElement("textarea");
  textarea.value = value;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  globalThis.document.body.append(textarea);
  textarea.select();
  const copied = globalThis.document.execCommand("copy");
  textarea.remove();
  if (!copied) throw new Error("clipboard-copy-failed");
}

export function SyntaxHighlightedCode({ language, source }) {
  const normalizedLanguage = normalizeCodeLanguage(language);
  const languageLabel = codeLanguageLabel(normalizedLanguage);
  const tokens = useMemo(
    () => highlightCode(source, normalizedLanguage),
    [normalizedLanguage, source],
  );
  const [copyState, setCopyState] = useState("idle");
  const resetTimer = useRef(null);

  useEffect(
    () => () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    },
    [],
  );

  const copy = async () => {
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    try {
      await writeClipboard(source);
      setCopyState("success");
    } catch {
      setCopyState("failure");
    }
    resetTimer.current = window.setTimeout(() => {
      setCopyState("idle");
      resetTimer.current = null;
    }, 1800);
  };

  const copied = copyState === "success";
  return (
    <div className={`course-code-block language-${normalizedLanguage}`}>
      <div className="course-code-toolbar">
        <span className="course-code-language">{languageLabel}</span>
        <button
          type="button"
          className={`course-code-copy ${copied ? "copied" : ""}`}
          aria-label={
            copied
              ? `${languageLabel} 코드 복사됨`
              : `${languageLabel} 코드 복사`
          }
          onClick={() => void copy()}
        >
          {copied ? (
            <Check size={14} aria-hidden="true" />
          ) : (
            <Copy size={14} aria-hidden="true" />
          )}
          <span>{copied ? "복사됨" : "복사"}</span>
        </button>
      </div>
      <pre tabIndex={0} aria-label={`${languageLabel} 코드 블록`}>
        <code>
          {tokens.map((token, index) =>
            token.type === "plain" ? (
              token.value
            ) : (
              <span className={`syntax-token ${token.type}`} key={index}>
                {token.value}
              </span>
            ),
          )}
        </code>
      </pre>
      <span className="sr-only" role="status" aria-live="polite">
        {copyState === "success"
          ? "코드를 클립보드에 복사했습니다."
          : copyState === "failure"
            ? "코드를 복사하지 못했습니다."
            : ""}
      </span>
    </div>
  );
}
