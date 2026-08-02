import {
  Check,
  KeyRound,
  LogIn,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { providerService } from "../services/provider-service.js";
import { ActionButton, IconAction } from "../ui/UiPrimitives.jsx";
import "./provider-settings.css";

const TYPE_DETAILS = {
  openai: {
    label: "OpenAI API",
    model: "gpt-4o-mini",
    description: "OpenAI의 공식 API Key를 사용합니다.",
  },
  gemini: {
    label: "Gemini API",
    model: "gemini-2.5-flash",
    description: "Google AI Studio에서 발급한 Gemini API Key를 사용합니다.",
  },
  "openai-compatible": {
    label: "OpenAI 호환",
    model: "",
    description: "Ollama, LM Studio 또는 사설 OpenAI 호환 서버를 연결합니다.",
  },
  codex: {
    label: "Codex CLI Auth",
    model: "",
    description: "설치된 Codex CLI의 공식 로그인 상태를 재사용합니다. 인증 파일은 앱이 읽거나 복사하지 않습니다.",
  },
};

const EMPTY_FORM = {
  id: "",
  name: "OpenAI API",
  type: "openai",
  baseUrl: "",
  model: TYPE_DETAILS.openai.model,
  apiKey: "",
  reasoningEffort: "default",
};

export function ProviderSettingsDialog({ onClose }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [profiles, setProfiles] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [message, setMessage] = useState("");
  const [sessionOnly, setSessionOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const [codexStatus, setCodexStatus] = useState(null);
  const [models, setModels] = useState([]);

  const refresh = async () => {
    try {
      const result = await providerService.list();
      if (result.ok) setProfiles(result.value);
      else setMessage(result.error.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "제공자 목록을 불러오지 못했습니다.");
    }
  };

  const refreshCodex = async (providerId = form.id) => {
    if (!providerId) return;
    setBusy(true);
    try {
      const result = await providerService.authStatus({ providerId });
      if (result.ok) setCodexStatus(result.value);
      else setMessage(result.error.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Codex 상태를 확인하지 못했습니다.");
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    dialogRef.current?.showModal();
    void refresh();
  }, []);

  const select = (profile, clearMessage = true) => {
    setForm({
      id: profile.id,
      name: profile.name,
      type: profile.type,
      baseUrl: profile.type === "openai-compatible" ? profile.baseUrl : "",
      model: profile.model,
      apiKey: "",
      reasoningEffort: profile.reasoningEffort ?? "default",
    });
    setSessionOnly(false);
    setCodexStatus(null);
    setModels([]);
    if (profile.type === "codex") void refreshCodex(profile.id);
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
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "요청을 처리하지 못했습니다.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    const input = {
      ...(form.id && { id: form.id }),
      name: form.name,
      type: form.type,
      baseUrl: form.type === "openai-compatible" ? form.baseUrl : "",
      model: form.model,
      reasoningEffort: form.reasoningEffort,
      ...(form.type !== "codex" && form.apiKey ? { apiKey: form.apiKey } : {}),
      persistKey: form.type === "codex" ? false : !sessionOnly,
      sessionOnlyConfirmed: form.type === "codex" ? false : sessionOnly,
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
  const keyProvider = form.type !== "codex";
  const typeDetail = TYPE_DETAILS[form.type];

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
              setCodexStatus(null);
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
              <small>
                {profile.isDefault ? "기본값 · " : ""}
                {TYPE_DETAILS[profile.type]?.label ?? profile.type}
              </small>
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
            <select
              name="type"
              value={form.type}
              onChange={(event) => {
                const type = event.target.value;
                const currentDefaultName = TYPE_DETAILS[form.type].label;
                setForm({
                  ...form,
                  type,
                  name: form.id || (form.name && form.name !== currentDefaultName)
                    ? form.name
                    : TYPE_DETAILS[type].label,
                  baseUrl: type === "openai-compatible" ? form.baseUrl : "",
                  model: TYPE_DETAILS[type].model,
                  apiKey: "",
                  reasoningEffort: "default",
                });
                setCodexStatus(null);
              }}
            >
              {Object.entries(TYPE_DETAILS).map(([value, detail]) => (
                <option key={value} value={value}>{detail.label}</option>
              ))}
            </select>
            <small className="provider-help">{typeDetail.description}</small>
          </label>
          {form.type === "openai-compatible" ? (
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
          ) : null}
          <label>
            모델 {form.type === "codex" ? "(선택)" : ""}
            <input
              name="model"
              value={form.model}
              maxLength={200}
              required={form.type !== "codex"}
              placeholder={form.type === "codex" ? "비우면 Codex 기본 모델 사용" : "모델 이름"}
              onChange={(event) => setForm({ ...form, model: event.target.value })}
              list="provider-model-options"
            />
            <datalist id="provider-model-options">
              {models.map((model) => <option key={model} value={model} />)}
            </datalist>
            {selected ? (
              <ActionButton
                icon={RefreshCw}
                disabled={busy || (selected.requiresApiKey && !selected.hasKey)}
                onClick={() => void run(
                  () => providerService.listModels({ providerId: selected.id }),
                  "모델 목록을 불러왔습니다.",
                ).then((value) => value && setModels(value.models))}
              >
                모델 목록 불러오기
              </ActionButton>
            ) : null}
          </label>
          <label>
            추론 강도
            <select
              name="reasoningEffort"
              aria-label="추론 강도"
              value={form.reasoningEffort}
              onChange={(event) => setForm({ ...form, reasoningEffort: event.target.value })}
            >
              <option value="default">모델 기본값</option>
              <option value="low">낮음</option>
              <option value="medium">보통</option>
              <option value="high">높음</option>
            </select>
            <small className="provider-help">지원하는 OpenAI 계열 모델에만 요청 옵션으로 전달됩니다.</small>
          </label>
          {keyProvider ? (
            <>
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
            </>
          ) : selected ? (
            <section className="provider-codex-status" aria-label="Codex 인증 상태">
              <div>
                <strong>Codex CLI</strong>
                <span className={codexStatus?.loggedIn ? "ready" : "missing"}>
                  {codexStatus?.loggedIn ? "로그인됨" : "로그인 필요"}
                </span>
              </div>
              <dl>
                <dt>버전</dt><dd>{codexStatus?.version ?? "확인 전"}</dd>
                <dt>경로</dt><dd>{codexStatus?.executablePath ?? "찾지 못함"}</dd>
              </dl>
              <p>{codexStatus?.detail ?? "상태 새로고침을 실행하세요."}</p>
              <div className="provider-inline-actions">
                <ActionButton
                  icon={RefreshCw}
                  disabled={busy}
                  onClick={() => void refreshCodex()}
                >
                  상태 새로고침
                </ActionButton>
                <ActionButton
                  icon={LogIn}
                  disabled={busy || codexStatus?.installed === false}
                  onClick={() => window.confirm(
                    "Codex CLI의 공식 로그인 흐름을 시작합니다. 브라우저가 열릴 수 있습니다. 계속할까요?",
                  ) && void run(
                    () => providerService.login({ providerId: selected.id, confirmed: true }),
                    "Codex 공식 로그인 흐름을 시작했습니다. 완료 후 상태 새로고침을 눌러 확인하세요.",
                  )}
                >
                  Codex 로그인
                </ActionButton>
              </div>
            </section>
          ) : (
            <p className="provider-help">먼저 Codex 제공자를 저장한 뒤 로그인 상태를 확인할 수 있습니다.</p>
          )}
          <p role="status" aria-live="polite">{message}</p>
          <footer>
            {selected ? (
              <>
                {selected.requiresApiKey ? (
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
                  </>
                ) : null}
                <ActionButton
                  disabled={(selected.requiresApiKey && !selected.hasKey) || busy}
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
                  ).then((value) => {
                    if (value) {
                      setForm(EMPTY_FORM);
                      setCodexStatus(null);
                    }
                  })}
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
