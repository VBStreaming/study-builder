import { Check, KeyRound, Plus, Trash2, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { providerService } from "../services/provider-service.js";
import { ActionButton, IconAction } from "../ui/UiPrimitives.jsx";
import "./provider-settings.css";

const EMPTY_FORM = {
  id: "",
  name: "",
  baseUrl: "",
  model: "",
  apiKey: "",
};

export function ProviderSettingsDialog({ onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [profiles, setProfiles] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [message, setMessage] = useState("");
  const [sessionOnly, setSessionOnly] = useState(false);
  const [busy, setBusy] = useState(false);

  const refresh = async () => {
    const result = await providerService.list();
    if (result.ok) setProfiles(result.value);
    else setMessage(result.error.message);
  };

  useEffect(() => {
    dialogRef.current?.showModal();
    void refresh();
  }, []);

  const select = (profile, clearMessage = true) => {
    setForm({
      id: profile.id,
      name: profile.name,
      baseUrl: profile.baseUrl,
      model: profile.model,
      apiKey: "",
    });
    setSessionOnly(false);
    if (clearMessage) setMessage("");
  };

  const run = async (operation, successMessage) => {
    setBusy(true);
    setMessage("");
    try {
      const result = await operation();
      if (!result.ok) {
        setMessage(result.error.message);
        return null;
      }
      setMessage(successMessage);
      await refresh();
      return result.value;
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    const input = {
      ...(form.id && { id: form.id }),
      name: form.name,
      type: "openai-compatible",
      baseUrl: form.baseUrl,
      model: form.model,
      ...(form.apiKey && { apiKey: form.apiKey }),
      persistKey: !sessionOnly,
      sessionOnlyConfirmed: sessionOnly,
    };
    const saved = await run(
      () => providerService.save(input),
      form.id ? "설정을 저장했습니다." : "제공자를 추가했습니다.",
    );
    if (saved) {
      select(saved, false);
      setForm((current) => ({ ...current, apiKey: "" }));
    }
  };

  const selected = profiles.find((profile) => profile.id === form.id);

  return (
    <dialog
      ref={dialogRef}
      className="provider-settings"
      aria-labelledby={titleId}
      onCancel={onClose}
      onClose={onClose}
    >
      <header>
        <div>
          <span>데스크톱 설정</span>
          <h2 id={titleId}>AI 제공자</h2>
        </div>
        <IconAction label="제공자 설정 닫기" onClick={onClose}>
          <X size={18} />
        </IconAction>
      </header>

      <div className="provider-settings-body">
        <aside aria-label="저장된 제공자">
          <ActionButton
            icon={Plus}
            onClick={() => {
              setForm(EMPTY_FORM);
              setMessage("");
            }}
          >
            추가
          </ActionButton>
          {profiles.map((profile) => (
            <button
              type="button"
              key={profile.id}
              className={profile.id === form.id ? "selected" : ""}
              onClick={() => select(profile)}
            >
              <strong>{profile.name}</strong>
              <small>{profile.isDefault ? "기본값 · " : ""}{profile.model}</small>
            </button>
          ))}
        </aside>

        <form onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <label>
            제공자 이름
            <input
              name="name"
              value={form.name}
              maxLength={80}
              required
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </label>
          <label>
            유형
            <input value="OpenAI 호환" readOnly aria-readonly="true" />
          </label>
          <label>
            Base URL
            <input
              name="baseUrl"
              type="url"
              value={form.baseUrl}
              placeholder="https://example.com/v1"
              required
              onChange={(event) => setForm({ ...form, baseUrl: event.target.value })}
            />
          </label>
          <label>
            모델
            <input
              name="model"
              value={form.model}
              maxLength={200}
              required
              onChange={(event) => setForm({ ...form, model: event.target.value })}
            />
          </label>
          <label>
            API 키
            <input
              name="apiKey"
              type="password"
              value={form.apiKey}
              placeholder={selected?.maskedKey ?? "키를 입력하세요"}
              autoComplete="off"
              onChange={(event) => setForm({ ...form, apiKey: event.target.value })}
            />
          </label>
          <label className="provider-session-only">
            <input
              type="checkbox"
              checked={sessionOnly}
              onChange={(event) => setSessionOnly(event.target.checked)}
            />
            이 세션에서만 사용
          </label>
          <p role="status" aria-live="polite">{message}</p>
          <footer>
            {selected ? (
              <>
                <ActionButton
                  icon={KeyRound}
                  disabled={!form.apiKey || busy}
                  onClick={() => void run(
                    () => providerService.replaceKey({
                      providerId: selected.id,
                      apiKey: form.apiKey,
                      persistKey: !sessionOnly,
                      sessionOnlyConfirmed: sessionOnly,
                    }),
                    "키를 교체했습니다.",
                  )}
                >
                  키 교체
                </ActionButton>
                <ActionButton
                  disabled={!selected.hasKey || busy}
                  onClick={() => window.confirm("저장된 키를 지울까요?") && void run(
                    () => providerService.clearKey({ providerId: selected.id, confirmed: true }),
                    "키를 지웠습니다.",
                  )}
                >
                  키 지우기
                </ActionButton>
                <ActionButton
                  disabled={!selected.hasKey || busy}
                  onClick={() => void run(
                    () => providerService.test({
                      providerId: selected.id,
                      requestId: crypto.randomUUID(),
                    }),
                    "연결 테스트에 성공했습니다.",
                  )}
                >
                  연결 테스트
                </ActionButton>
                <ActionButton
                  icon={Check}
                  disabled={selected.isDefault || busy}
                  onClick={() => void run(
                    () => providerService.setDefault({ providerId: selected.id }),
                    "기본값으로 설정했습니다.",
                  )}
                >
                  기본값으로 설정
                </ActionButton>
                <ActionButton
                  icon={Trash2}
                  disabled={busy}
                  onClick={() => window.confirm("이 제공자를 삭제할까요?") && void run(
                    () => providerService.remove({ providerId: selected.id, confirmed: true }),
                    "제공자를 삭제했습니다.",
                  ).then(() => setForm(EMPTY_FORM))}
                >
                  삭제
                </ActionButton>
              </>
            ) : null}
            <ActionButton tone="primary" type="submit" disabled={busy}>
              {form.id ? "저장" : "추가"}
            </ActionButton>
          </footer>
        </form>
      </div>
    </dialog>
  );
}
