import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { useEffect, useRef } from "react";

export function TransientNotice({
  message,
  tone = "success",
  onDismiss,
  timeout = tone === "error" ? 0 : 4200,
}) {
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    if (!message || timeout <= 0) return undefined;
    const timer = window.setTimeout(() => dismissRef.current?.(), timeout);
    return () => window.clearTimeout(timer);
  }, [message, timeout]);

  if (!message) return null;
  const Icon = tone === "error" ? AlertTriangle : CheckCircle2;
  return (
    <div className={`practice-notice ${tone}`} role={tone === "error" ? "alert" : "status"}>
      <Icon size={16} aria-hidden="true" />
      <span>{message}</span>
      <button type="button" aria-label="메시지 닫기" onClick={onDismiss}>
        <X size={15} />
      </button>
    </div>
  );
}
