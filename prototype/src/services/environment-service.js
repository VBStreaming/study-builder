function desktopApi() {
  if (!window.studyBuilder?.environment || !window.studyBuilder?.workspace) {
    throw new Error("실습 환경 생성은 Electron 데스크톱 앱에서만 사용할 수 있습니다.");
  }
  return window.studyBuilder;
}

function unwrap(result) {
  if (result.ok) return result.value;
  const error = new Error(result.error.message);
  error.code = result.error.code;
  error.retryable = result.error.retryable;
  throw error;
}

export const environmentService = {
  isDesktop: window.studyBuilder !== undefined,
  inspect: async () => unwrap(await desktopApi().environment.inspect()),
  initializeSpringBoot: async () => unwrap(await desktopApi().workspace.initializeTemplate({
    templateId: "spring-boot-rest",
    confirmed: true,
  })),
};
