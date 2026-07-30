# Study Builder Desktop 개발·운영 가이드

전체 제품 설명, 아키텍처, 데이터 정책, BYOP 설정, 보안 경계와 문제 해결은 [루트 README](../README.md)를 기준으로 합니다. 이 문서는 `prototype/`에서 실행하는 명령과 desktop 복구 절차를 빠르게 확인하기 위한 운영용 요약입니다.

## 지원 기준

- macOS
- Node.js `22.23.1`
- npm
- Xcode Command Line Tools, Python 3, `make`
- Spring Boot 실습 실행 시 Java/JDK 21
- unsigned current-architecture package

Windows와 Linux package는 인증하지 않으며 macOS 산출물은 서명되지 않았고 공증되지 않았습니다.

## 설치와 개발 실행

```bash
npm ci
npm run dev:desktop
```

브라우저 fallback은 다음과 같이 실행합니다.

```bash
npm run dev
```

브라우저 fallback은 UI 검토용이며 실제 Workspace, 템플릿 생성, PTY, `safeStorage`, Electron IPC 검증을 대체하지 않습니다.

## 실습 Workspace 초기화

Electron 앱에서 빈 폴더를 선택하고 **환경 점검 → Spring Boot 환경 만들기**를 실행합니다. 내장 템플릿은 `resources/templates/spring-boot-rest.zip`이며 `npm run build:templates`로 source에서 결정적으로 다시 생성할 수 있습니다. 기존 파일이 있는 폴더는 덮어쓰지 않습니다.

환경 점검은 Java Runtime, `javac`, Python 3, Git, Homebrew, Codex CLI와 Gradle Wrapper를 실제 실행 파일 경로 기준으로 확인합니다. JDK와 Python은 앱이 자동 설치하지 않습니다.

## Provider 유형

- OpenAI API Key
- Gemini API Key
- OpenAI-compatible Base URL/API Key
- 설치된 Codex CLI의 기존 로그인 상태

Codex Provider는 인증 파일을 복사하지 않고 `codex login status`와 read-only·ephemeral `codex exec --json` 흐름만 사용합니다.

## 전체 검증

```bash
npm run typecheck
npm run test
npm run test:sites
npm run test:e2e
npm run build
npm run build:desktop
```

현재 별도 lint script는 없습니다. TypeScript, Vitest, Sites test, real-Electron Playwright, production build, `git diff --check`가 정적·회귀 검증을 담당합니다.

## macOS 패키징과 설치본 검사

```bash
npm run package:dir
npm run package:mac
npm run inspect:package
npm run test:packaged
```

`release/`는 ignored output입니다. 인증서, API Key, userData, Workspace fixture, 테스트 증거를 산출물이나 Git에 포함하지 않습니다.

## 데이터와 복구

Electron `userData` 아래 suffix는 다음과 같습니다.

```text
study-builder/app-data.json
study-builder/app-data.json.bak
study-builder/app-data.json.corrupt-<timestamp>-<id>
study-builder/providers/provider-profiles.json
study-builder/providers/provider-<id>.key
```

손상된 primary JSON은 삭제하지 않고 `.corrupt-*`로 보존합니다. 정상 backup이 있으면 복구하고, 없으면 seed 데이터로 시작합니다. Workspace 원본은 이 디렉터리에 복사되지 않습니다.

Provider metadata에는 키 원문이 없습니다. 키는 macOS `safeStorage`가 가능할 때만 암호화해 저장하며, 그렇지 않으면 사용자가 확인한 세션 전용 메모리 저장만 허용합니다.

## 권한 경계

- Renderer에는 Node.js, Electron, raw IPC를 노출하지 않습니다.
- Workspace는 사용자가 승인한 canonical root 내부의 허용된 텍스트 파일만 접근합니다.
- AI Context는 승인된 질문, 현재 페이지·단계, 선택 파일, 제한된 터미널 요약만 포함합니다.
- AI 출력은 파일이나 터미널 capability를 직접 호출하지 못합니다.
- 터미널은 `./gradlew test --tests '*PostControllerTest'`의 정확한 승인만 실행합니다.
- 테스트 주입은 Main의 `NODE_ENV=test` 분기이며 preload API에 노출되지 않습니다.

## 복구 체크리스트

### 개발 창이 흰 화면인 경우

```bash
npm run build:desktop
npm run test:e2e
```

Vite React Refresh preamble의 정확한 CSP hash와 개발 HTML preamble을 함께 확인합니다. `unsafe-inline`은 사용하지 않습니다.

### native PTY가 로드되지 않는 경우

```bash
npm ci
npm rebuild node-pty
```

Node.js와 macOS architecture가 맞는지 확인하고 다른 플랫폼에서 복사된 `node_modules`를 제거한 뒤 다시 설치합니다.

### 저장소가 손상된 경우

앱을 종료한 후 `userData`의 `study-builder/`에서 `.corrupt-*`와 `.bak`을 보존합니다. 자동 복구가 실패하면 원본을 삭제하지 말고 오류 출력을 확인합니다.

### Workspace 또는 Provider 오류

Workspace root, 심볼릭 링크, 비밀 파일 정책, 외부 수정 revision을 확인합니다. Provider 유형에 맞는 인증과 endpoint를 확인합니다. OpenAI-compatible은 HTTPS 또는 loopback HTTP를 사용하고, Codex는 CLI 설치·로그인 상태를 확인합니다.

## 테스트 자격 증명

모든 자동화 테스트는 fake Provider와 임시 userData·Workspace를 사용하므로 실제 API Key가 필요하지 않습니다.
