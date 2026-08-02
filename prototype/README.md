# Study Builder Desktop 개발·운영 가이드

전체 제품 설명, 보안 경계와 사용자 흐름은 [루트 README](../README.md)를 기준으로 합니다. 이 문서는 `prototype/` 디렉터리에서 사용하는 명령과 복구 절차를 요약합니다.

강의 목차, 읽기 전용 위키 Markdown, 실습 계약과 Spring Boot 시작 템플릿을 만드는 방법은 [강의 자료 제작 방법](docs/course-authoring.md)을 참고합니다.

## 지원 기준

- macOS
- Node.js `22.23.1`
- npm
- Xcode Command Line Tools, Python 3와 `make`
- Spring Boot 실습용 Java 21 JDK
- unsigned current-architecture package

Windows와 Linux package는 인증하지 않으며 macOS 산출물은 서명되지 않았고 공증되지 않았습니다.

## 설치와 개발 실행

```bash
npm ci
npm run build:course
npm run build:templates
npm run dev:desktop
```

브라우저 fallback은 다음과 같이 실행합니다.

```bash
npm run dev
```

브라우저 fallback은 UI 검토용입니다. 실제 Workspace, 템플릿 생성, PTY, `safeStorage`와 Electron IPC를 가짜 데이터로 대체하지 않습니다.

## 전체 검증

```bash
npm run build:templates
npm run build:course
npm run typecheck
npm run test
npm run test:sites
npm run test:e2e
npm run build
npm run build:desktop
```

별도 lint script는 없습니다. TypeScript, Vitest, Sites test, real-Electron Playwright, production build와 `git diff --check`를 사용합니다.

## macOS 패키징과 설치본 검사

```bash
npm run package:dir
npm run package:mac
npm run inspect:package
npm run test:packaged
```

`release/`는 ignored output입니다. 패키지에는 `resources/templates/spring-boot-rest.zip`이 포함되어야 합니다. 인증서, API Key, userData, Workspace fixture와 테스트 증거를 Git에 포함하지 않습니다.

## Spring Boot 실습 환경

학습 화면에서 빈 폴더를 선택한 뒤 환경 점검을 실행합니다. Java Runtime과 `javac` 21 이상이 확인되면 Spring Boot 템플릿을 생성할 수 있습니다. 생성기는 기존 파일을 덮어쓰지 않으며 template ZIP의 경로, 압축 방식, CRC32와 크기 제한을 검증합니다.

강의는 16개 읽기 전용 문서와 18개 기능 단위 실습으로 구성됩니다. 각 실습에 등록된 정확한 Gradle 명령만 승인되며, 성공한 실행 또는 관찰 노트가 있어야 완료됩니다. 첫 실행에는 Gradle 8.14.4와 Spring dependency 다운로드를 위한 네트워크가 필요합니다. Gradle 배포 ZIP은 공식 SHA-256으로 검증됩니다.

바로 실습하기는 manifest의 대상 경로에 상위 폴더와 **빈 파일**을 만듭니다. 답안 코드를 자동으로 채우지 않습니다. 시작 템플릿에는 Context Test만 포함되어 있으므로 후반 단계의 manifest 검증 클래스는 강의 자료 배포 전에 별도로 완성해야 합니다.

Monaco는 Java·Spring snippet과 기본 hover를 제공하고, 템플릿은 VS Code용 Java·Gradle·Spring 확장을 권장합니다. 앱 내부에는 classpath 기반 Java Language Server가 아직 없습니다.

## Provider

지원 유형은 OpenAI, Gemini, OpenAI-compatible과 Codex CLI Auth입니다.

- OpenAI·Gemini: API Key와 model 입력
- OpenAI-compatible: Base URL, API Key와 model 입력
- Codex: 설치된 CLI의 `codex login status`를 확인하고 공식 로그인 상태 재사용

API Provider는 지원하는 경우 모델 목록을 조회합니다. OpenAI 계열은 기본값 또는 `low`·`medium`·`high` 추론 강도를 설정할 수 있습니다.

Codex credential 파일은 Study Builder가 읽거나 복사하지 않습니다. Codex 요청은 read-only sandbox와 ephemeral session으로 실행합니다.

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

Provider metadata에는 API Key 원문이 없습니다. key는 macOS `safeStorage`가 가능할 때만 암호화해 저장하며, 그렇지 않으면 사용자가 확인한 세션 전용 메모리 저장만 허용합니다. Codex Provider는 Study Builder key 파일을 사용하지 않습니다.

## 권한 경계

- Renderer에는 Node.js, Electron과 raw IPC를 노출하지 않습니다.
- Workspace는 사용자가 승인한 canonical root 내부의 허용된 파일만 접근합니다.
- 템플릿은 빈 Workspace에만 생성하고 실패 시 생성 파일을 롤백합니다.
- AI Context는 승인된 질문, 현재 페이지·단계, 선택 파일과 제한된 터미널 요약만 포함합니다.
- AI 출력은 파일이나 터미널 capability를 직접 호출할 수 없습니다.
- 터미널은 `./gradlew test`의 정확한 승인만 실행합니다.
- 테스트 주입은 Main의 `NODE_ENV=test` 분기이며 preload API에 노출되지 않습니다.

## 복구 체크리스트

### 개발 창이 흰 화면인 경우

```bash
npm run build:desktop
npm run test:e2e
```

Vite React Refresh preamble의 정확한 CSP hash와 개발 HTML preamble을 함께 확인합니다. `script-src 'unsafe-inline'`은 사용하지 않습니다.

### native PTY가 로드되지 않는 경우

```bash
npm ci
npm rebuild node-pty
```

Node.js와 macOS architecture를 확인하고 다른 플랫폼에서 복사된 `node_modules`를 재사용하지 않습니다.

### 실습 환경을 만들 수 없는 경우

선택 폴더가 비어 있는지, Java와 `javac`가 21 이상인지, template ZIP이 패키지 Resources에 포함됐는지 확인합니다. Python 3는 `unzip`이 없을 때 Gradle ZIP 압축 해제의 보조 수단입니다.

### Workspace 또는 Provider 오류

Workspace root, 심볼릭 링크, 비밀 파일, 외부 변경 revision을 확인합니다. Provider별 key와 model을 확인하고, OpenAI-compatible은 HTTPS 또는 loopback HTTP만 사용합니다. Codex는 CLI 설치·로그인 상태를 다시 확인합니다.

## 테스트 자격 증명

모든 자동화 테스트는 fake Provider와 임시 userData·Workspace를 사용하므로 실제 API Key가 필요하지 않습니다.
