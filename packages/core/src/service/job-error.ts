export class JobServiceError extends Error {
  constructor(readonly code: "NOT_FOUND" | "NOT_READY" | "INVALID_JOB" | "INVALID_REQUEST"
    | "NOT_RETRYABLE" | "INVALID_ANSWERS" | "QUIZ_NOT_FOUND" | "EXERCISE_NOT_FOUND") {
    super(code);
    this.name = "JobServiceError";
  }
}

const messages: Readonly<Record<string, string>> = {
  INVALID_REQUEST: "요청 내용을 확인해 주세요.",
  PROFILE_CONSENT_REQUIRED: "학습 프로필 공유에 동의해 주세요.",
  INVALID_SOURCE_PACK: "학습 자료 묶음의 형식을 확인해 주세요.",
  SOURCE_PACK_REQUIRED: "이 주제에 맞는 학습 자료 묶음이 필요합니다.",
  UNSAFE_OUTPUT_PATH: "이 위치에는 결과를 저장할 수 없습니다.",
  VAULT_OUTPUT_OVERLAP: "교재를 노트 보관함과 다른 위치에 저장해 주세요.",
  OUTPUT_NOT_OWNED: "이 작업의 저장 위치를 확인할 수 없습니다.",
  OUTPUT_BUSY: "다른 작업이 저장 중입니다. 잠시 후 다시 시도해 주세요.",
  OUTPUT_IO: "저장된 작업을 읽거나 쓸 수 없습니다.",
  PUBLISHED_OUTPUT: "이 위치에는 이미 교재가 발행되었습니다.",
  INVALID_CHECKPOINT_CONFIG: "작업 단계 설정을 확인해 주세요.",
  INVALID_STAGE_OUTPUT: "생성된 내용이 교재 형식에 맞지 않습니다.",
  PROVIDER_AUTH: "생성 서비스 인증에 실패했습니다.",
  PROVIDER_ABORTED: "생성 요청이 중단되었습니다.",
  PROVIDER_TIMEOUT: "생성 서비스의 응답 시간이 초과되었습니다.",
  PROVIDER_TRANSPORT: "생성 서비스에 연결할 수 없습니다.",
  INVALID_PROVIDER_INPUT: "생성 서비스에 보낼 내용을 확인해 주세요.",
  UNSUPPORTED_CLAIM: "학습 자료에서 주장의 근거를 찾을 수 없습니다.",
  VERIFICATION_FAILED: "교재의 근거를 확인할 수 없습니다.",
  UNKNOWN_CONCEPT_ID: "학습 자료에 없는 개념이 포함되어 있습니다.",
  INVALID_PRACTICE_SPEC: "실습 문제의 형식을 확인해 주세요.",
  INVALID_VAULT_ROOT: "노트 보관함의 위치를 확인해 주세요.",
  VAULT_SCAN_UNAVAILABLE: "노트 보관함을 읽을 수 없습니다.",
  VAULT_NOT_ALLOWED: "허용된 노트 보관함을 선택해 주세요.",
  VAULT_CONSENT_REQUIRED: "노트 보관함 사용에 동의해 주세요.",
  NOT_FOUND: "요청한 항목을 찾을 수 없습니다.",
  QUIZ_NOT_FOUND: "퀴즈를 찾을 수 없습니다.",
  EXERCISE_NOT_FOUND: "실습 문제를 찾을 수 없습니다.",
  NOT_READY: "요청한 자료가 아직 준비되지 않았습니다.",
  NOT_RETRYABLE: "현재 상태에서는 작업을 다시 시도할 수 없습니다.",
  INVALID_ANSWERS: "제출한 퀴즈 답안을 확인해 주세요.",
  INVALID_JSON: "요청 본문의 JSON 형식을 확인해 주세요.",
  JSON_REQUIRED: "요청 본문을 JSON으로 보내 주세요.",
  BODY_TOO_LARGE: "요청 본문의 크기를 줄여 주세요.",
  FORBIDDEN_HOST: "허용되지 않은 호스트입니다.",
  FORBIDDEN_ORIGIN: "허용되지 않은 출처의 요청입니다.",
  FORBIDDEN_PREFLIGHT: "이 교차 출처 요청은 허용되지 않습니다.",
  METHOD_NOT_ALLOWED: "지원하지 않는 요청 방식입니다.",
  INTERNAL_ERROR: "요청을 처리하는 중 오류가 발생했습니다.",
  JOB_FAILED: "교재를 생성하는 중 오류가 발생했습니다.",
};

export function publicErrorMessage(code: string): string {
  return Object.hasOwn(messages, code) ? messages[code] : messages.INTERNAL_ERROR;
}
