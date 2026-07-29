import { useState } from "react";

export function useSavePreview(onSavedToWiki) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  const save = async () => {
    if (pending) return false;
    setPending(true);
    setError(null);
    const saved = await onSavedToWiki();
    if (saved) {
      setOpen(false);
      return true;
    }
    setPending(false);
    setError("저장하지 못했습니다. 미리보기 내용은 그대로 남아 있습니다.");
    return false;
  };

  return {
    open,
    pending,
    error,
    show: () => setOpen(true),
    cancel: () => setOpen(false),
    save,
  };
}
