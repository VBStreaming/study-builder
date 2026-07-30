# Study Builder

Study Builder는 사용자가 직접 선택한 로컬 Workspace에서 학습 자료를 읽고, 코드를 편집하고, 제한된 명령을 실행하며, 사용자가 제공한 OpenAI 호환 AI Provider의 도움을 받을 수 있는 Electron 기반 학습 애플리케이션입니다.

현재 저장소의 MVP는 **로컬 우선**, **사용자 승인 기반**, **BYOP(Bring Your Own Provider)** 원칙을 따릅니다. 클라우드 계정, 동기화, 협업, 결제, 자동 업데이트 기능은 포함하지 않습니다.

## 현재 MVP 기능

- 개인 학습서 라이브러리와 위키형 학습 화면
- 실습형 학습서의 Guide, 파일 트리, Monaco Editor, xterm 터미널
- 로컬 위키 문서, 학습 위치, 패널 크기, 최근 실행 결과 저장 및 재시작 복원
- 사용자가 선택한 Workspace의 텍스트 파일 탐색, 생성, 편집, 충돌 감지, 이름 변경, 휴지통 이동
- Workspace 외부 경로, 심볼릭 링크, 비밀 파일, 바이너리 파일, 과대 파일 차단
- 정확히 승인된 Gradle 테스트 명령만 실행하는 PTY 터미널
- OpenAI 호환 Provider 등록, 연결 검사, 기본 Provider 지정, 키 교체·삭제
- 승인 전 AI Context 미리보기, SSE 스트리밍, 수정안 검토·적용, 위키 노트 저장
- Home, Wiki, Learning Mode 간 상태 보존과 1440px·1280px·1024px 반응형 레이아웃

## 아키텍처

```text
Renderer (React)
    │ window.studyBuilder: 제한된 도메인 API
    ▼
Preload (contextBridge)
    │ 고정 IPC 채널, payload/event 검증, listener 소유권 관리
    ▼
Electron Main
    ├─ Local Repository ─ JSON 원자적 저장·백업·손상 보존
    ├─ Workspace Service ─ 사용자 승인 루트 내부 파일 작업·watch
    ├─ Terminal Service ─ 일회용 승인 토큰·node-pty·강제 정리
    ├─ Provider Adapter ─ OpenAI-compatible SSE·취소·오류 정규화
    └─ Assistant Context Builder ─ 승인된 최소 문맥·revision 재검증
```

### Electron Main

창 생성, 보안 WebPreferences, navigation·popup·download 차단, CSP, IPC 등록, 서비스 수명주기와 종료 정리를 담당합니다. 단일 인스턴스만 허용하며, 창이 닫힐 때 watcher, AI stream, 승인 토큰, PTY를 정리합니다.

### Preload

`contextBridge`로 `window.studyBuilder`만 노출합니다. Renderer에는 Node.js, Electron 객체, raw `ipcRenderer`가 노출되지 않습니다. 각 이벤트는 식별자, 상대 경로, sequence, payload 크기를 다시 검증합니다.

### Renderer

React UI가 Home, Wiki, Learning Mode를 구성합니다. Monaco Editor와 xterm은 Renderer에 있지만 실제 파일·프로세스 권한은 Main의 검증된 IPC를 통해서만 사용합니다.

### Local Repository

학습 위치, 위키 문서, 패널 배치, Workspace 메타데이터, 최근 실행 요약을 JSON으로 원자적 저장합니다. 저장 전 기존 파일을 백업하고, 손상된 파일은 이름을 바꾸어 보존한 뒤 백업 또는 seed 데이터로 복구합니다.

### Workspace Filesystem

사용자가 macOS 폴더 선택기에서 승인한 하나의 canonical root만 접근합니다. `..`, 절대 경로, 심볼릭 링크, root 이탈, 무시 디렉터리, 비밀 파일명·확장자, 지원하지 않는 바이너리를 거부합니다. 저장은 revision 기반 충돌 검사를 거치며 삭제는 영구 삭제가 아니라 OS 휴지통을 사용합니다.

### PTY Terminal

MVP에서 실행 가능한 명령은 현재 `./gradlew test --tests PostControllerTest` 하나입니다. UI에 표시된 정확한 명령을 승인하면 Main이 60초 유효한 일회용 토큰을 발급하고, 시작 시 다시 Workspace와 실행 파일을 검증합니다. 취소는 SIGINT, SIGTERM, 최종 강제 종료 순으로 진행하고 자식 프로세스까지 정리합니다.

### Provider Adapter

현재 Provider 타입은 `openai-compatible` 하나입니다. HTTPS endpoint를 기본으로 허용하며 로컬 개발용 loopback 주소에 한해 HTTP를 허용합니다. Base URL은 `/v1` 형식으로 정규화되고, `/chat/completions` SSE 응답을 제한된 크기로 스트리밍합니다.

### Assistant Context Builder

AI 요청 전 사용자가 문맥 manifest를 확인하고 승인해야 합니다. 승인된 질문, 현재 학습 페이지·단계, 선택한 텍스트 파일의 내용·revision, 제한된 터미널 요약만 포함합니다. Workspace 전체, 다른 파일, Provider 키, 앱 내부 저장소, 환경 변수는 포함하지 않습니다. 승인 후 파일 revision 또는 snapshot이 바뀌면 요청은 충돌로 중단됩니다.

## 요구 환경

- macOS
- Node.js `22.23.1` (`prototype/.nvmrc`, `>=22.23.1 <23`)
- npm
- Git
- `node-pty` native build 도구
  - Xcode Command Line Tools
  - Python 3
  - `make`와 C/C++ toolchain

현재 배포 검증 대상은 macOS의 unsigned current-architecture build입니다. Windows와 Linux 패키지는 지원 대상으로 인증하지 않습니다.

## 의존성 설치

```bash
cd prototype
npm ci
```

`postinstall`에서 Electron ABI에 맞춰 native dependency를 준비합니다. Node.js 버전이 다르거나 다른 운영체제에서 복사된 `node_modules`를 재사용하지 마십시오.

## Electron 개발 실행

```bash
cd prototype
npm run dev:desktop
```

이 명령은 Vite 개발 서버를 시작한 뒤 Electron Main과 Preload를 빌드하고 실제 Electron 창을 실행합니다.

## 브라우저 fallback 실행

```bash
cd prototype
npm run dev
```

브라우저 fallback은 레이아웃과 읽기 흐름 검토용입니다. 실제 Workspace, native PTY, `safeStorage` 등 privileged desktop 기능의 완료 검증으로 사용하지 않습니다.

## 검증 명령

```bash
cd prototype
npm run typecheck
npm run test
npm run test:sites
npm run test:e2e
npm run build
npm run build:desktop
```

- `typecheck`: Renderer TypeScript 검사
- `test`: Unit·Integration Vitest
- `test:sites`: 기존 Sites worker 계약 4개 검사
- `test:e2e`: retry 0인 실제 Electron Playwright 검사
- `build`: production Renderer와 Sites fallback 산출물 생성
- `build:desktop`: Renderer build 후 Main·Preload TypeScript build

별도 lint script는 현재 설정되어 있지 않습니다. 정적 검증은 TypeScript, 테스트, `git diff --check`, 보안 검색으로 수행합니다.

## macOS 패키징

```bash
cd prototype
npm run package:dir
npm run package:mac
npm run inspect:package
npm run test:packaged
```

- `package:dir`: ignored `release/` 아래 unsigned `.app` 생성
- `package:mac`: DMG와 ZIP 생성
- `inspect:package`: ASAR 필수 파일, 금지 파일, credential 패턴, `node-pty` ABI 검사
- `test:packaged`: 임시 userData와 Workspace를 사용해 설치본을 직접 실행하고 재시작 복원까지 검사

패키징 산출물은 Git에 커밋하지 않습니다. 현재 앱은 **서명되지 않았고 공증되지 않았습니다**.

## 데이터 저장 위치와 정책

Electron이 반환하는 `userData` 디렉터리를 기준으로 다음 suffix를 사용합니다.

```text
study-builder/
├─ app-data.json
├─ app-data.json.bak
├─ app-data.json.corrupt-<timestamp>-<id>
└─ providers/
   ├─ provider-profiles.json
   └─ provider-<id>.key
```

패키징된 macOS 앱에서는 일반적으로 `~/Library/Application Support/Study Builder/`가 `userData`가 됩니다. 개발 빌드는 Electron 앱 이름에 따라 상위 디렉터리가 달라질 수 있으므로, 백업·복구 시에는 위 `study-builder/` suffix를 기준으로 확인하십시오.

- `app-data.json`: 위키, 내비게이션, UI 배치, 최근 실행 요약
- `.bak`: 마지막 정상 저장본
- `.corrupt-*`: 파싱 또는 schema 검증에 실패한 원본을 삭제하지 않고 보존한 파일
- `provider-profiles.json`: 이름, endpoint, model, 기본값 등 비밀이 아닌 메타데이터
- `provider-<id>.key`: `safeStorage`로 암호화된 키

손상된 primary 데이터는 보존 후 정상 backup을 복원합니다. backup도 사용할 수 없으면 seed 데이터로 시작하며 손상본은 남겨 둡니다.

## Workspace와 앱 내부 데이터의 차이

| 구분 | 위치 | 내용 | 앱의 권한 |
|---|---|---|---|
| 앱 내부 데이터 | Electron `userData`의 `study-builder/` | 위키, 화면 상태, Provider metadata와 암호화 키 | 앱이 원자적 저장·복구 |
| Workspace | 사용자가 선택한 외부 폴더 | 실제 학습 프로젝트와 코드 | 승인된 root 내부의 허용된 텍스트 파일만 |

Workspace를 선택해도 앱이 폴더 전체를 앱 내부 저장소로 복사하지 않습니다. 앱 내부 위키 노트와 Workspace 소스 파일은 별도 revision과 저장 흐름을 사용합니다.

## API Key 저장 정책

Provider 키 원문은 JSON metadata, Renderer 상태, AI Context, 로그에 저장하지 않습니다.

- **영구 저장**: macOS `safeStorage` 사용 가능 시에만 암호화 파일로 저장합니다.
- **세션 전용**: 사용자가 명시적으로 확인한 경우 Main 메모리에만 보관하며 앱 종료 시 제거합니다.
- `safeStorage`가 없을 때 평문 영구 저장으로 자동 전환하지 않습니다.
- UI와 IPC에는 `hasKey`와 마스킹 문자열만 반환합니다.

실제 API Key를 Git fixture, 테스트 환경 변수, 스크린샷, 패키지에 넣지 마십시오.

## BYOP Provider 설정

1. 앱에서 **AI 제공자 설정**을 엽니다.
2. Provider 이름, Base URL, model을 입력합니다.
3. API Key의 영구 저장 또는 세션 전용 사용을 선택합니다.
4. 연결 검사를 실행합니다.
5. 사용할 Provider를 기본값으로 지정합니다.

Base URL 예시는 문서에 고정된 실키를 포함하지 않습니다. HTTPS endpoint를 사용하고, 로컬 테스트 서버만 loopback HTTP를 사용하십시오. `/v1`은 앱이 정규화합니다.

## 지원 Provider 범위

MVP는 OpenAI Chat Completions 호환 SSE endpoint만 지원합니다.

- Provider type: `openai-compatible`
- 요청 endpoint: 정규화된 Base URL의 `/chat/completions`
- 인증: Bearer API Key
- 응답: `text/event-stream`

Anthropic 전용 Messages API, Gemini 전용 API, 로컬 모델 자동 탐색, OAuth, tool calling, 이미지 입력은 MVP 범위 밖입니다. 해당 서비스도 OpenAI 호환 gateway를 제공하는 경우에만 연결할 수 있습니다.

## AI Context 포함·제외 정보

**포함**

- 사용자가 입력한 질문
- 현재 학습 페이지와 단계
- 사용자가 선택한 한 개의 허용된 텍스트 파일과 revision
- 최대 64 KiB의 최근 터미널 요약
- 전송 전 표시되는 파일 경로·크기·revision manifest

**제외**

- Workspace 전체 또는 임의의 다른 파일
- `.git`, `node_modules`, build 산출물과 비밀 파일
- Provider API Key
- 환경 변수, 앱 내부 JSON, 다른 책의 문서
- 승인 후 변경된 파일 snapshot

전체 Context는 최대 128 KiB입니다. 응답과 수정안도 상한을 두며 취소·timeout·protocol 오류를 정규화합니다. AI 응답은 명령을 직접 실행하지 못하고, 수정안도 사용자가 검토·적용·저장해야 Workspace에 반영됩니다.

## 터미널 승인 정책

- 표시 문자열, 실행 파일, 인자 배열이 allowlist와 정확히 일치해야 합니다.
- 현재 allowlist는 `./gradlew test --tests PostControllerTest`입니다.
- 승인 토큰은 WebContents owner와 현재 Workspace에 묶인 60초 유효 일회용 값입니다.
- 실행 직전에 `gradlew`가 일반 파일이며 심볼릭 링크가 아닌지 다시 검사합니다.
- shell 문자열 실행이나 AI가 생성한 임의 명령은 허용하지 않습니다.
- 창 종료, navigation, 취소 시 PTY와 listener를 정리합니다.

## 보안 정책

- `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`
- 고정된 preload bridge와 고정 IPC capability만 사용
- sender origin, owner WebContents, payload schema와 크기 검증
- 외부 navigation, popup, download 차단
- 개발 CSP는 현재 Vite React Refresh preamble의 정확한 hash만 허용
- 패키징 CSP는 `script-src 'self'` 유지
- Workspace canonical path·symlink·secret·binary·size 정책 적용
- 파일 저장, rename, 외부 변경에 revision 충돌 검사
- Provider endpoint는 HTTPS 또는 loopback HTTP만 허용
- 테스트 주입은 Main에서 `NODE_ENV=test`일 때만 평가되고 Renderer API로 노출되지 않음

## unsigned macOS 앱 실행 주의 사항

현재 `.app`, DMG, ZIP은 개발·검증용이며 서명되지 않았고 공증되지 않았습니다. macOS가 최초 실행을 차단할 수 있습니다. 출처와 checksum을 직접 확인한 로컬 산출물만 Finder의 **열기** 동작 또는 시스템 설정의 보안 안내를 통해 실행하십시오. 배포용 인증서, Developer ID 서명, hardened runtime, notarization은 MVP 이후 작업입니다.

## 문제 해결

### 포트 5173 충돌

다른 Vite 프로세스를 종료한 뒤 `npm run dev:desktop`을 다시 실행합니다. 강제로 다른 포트를 사용하면 Electron 개발 URL 계약과 E2E가 달라질 수 있으므로 기본 포트를 비우는 방식이 우선입니다.

### Electron 흰 화면

1. 터미널의 Vite와 Electron 오류를 확인합니다.
2. `npm run build:desktop`으로 Main·Preload·Renderer build를 확인합니다.
3. 개발 HTML의 React Refresh preamble과 CSP hash가 함께 유지되는지 확인합니다.
4. `unsafe-inline`을 추가해 우회하지 마십시오.

### node-pty rebuild 오류

Node.js `22.23.1`, Xcode Command Line Tools, Python 3를 확인한 뒤 현재 macOS architecture에서 의존성을 다시 설치합니다.

```bash
cd prototype
npm ci
npm rebuild node-pty
```

다른 OS 또는 architecture에서 생성된 `node_modules`를 복사해 사용하지 마십시오.

### Workspace 권한 오류

폴더 선택을 취소하지 않았는지, 파일이 승인된 root 내부인지, 심볼릭 링크가 아닌지, `.git`·`node_modules`·`dist`·비밀 파일 정책에 걸리지 않는지 확인합니다. 파일이 외부에서 변경됐다면 편집 내용을 보존한 채 reload 또는 충돌 해결 흐름을 사용합니다.

### Provider 연결 오류

Base URL이 HTTPS인지 확인하고, 로컬 서버만 loopback HTTP를 사용합니다. endpoint에 query·fragment·내장 credential을 넣지 마십시오. API Key가 존재하고 기본 Provider가 지정됐는지 확인한 뒤 연결 검사를 다시 실행합니다. 인증, rate limit, server, timeout, network, protocol 오류는 서로 다른 상태로 표시됩니다.

## 테스트 자격 증명

Unit, Integration, Electron E2E, 패키지 Smoke Test는 로컬 fake Provider를 사용합니다. 테스트 실행에 실제 API Key가 필요하지 않습니다.

## 알려진 제한과 MVP 제외 범위

- unsigned, not-notarized macOS current-architecture package만 대상
- Windows·Linux package 인증 없음
- Provider는 OpenAI-compatible Chat Completions SSE 한 종류
- 터미널 명령은 단일 Gradle 테스트 allowlist
- Git GUI, language server, debugger, plugin marketplace 없음
- 로그인, cloud sync, collaboration, telemetry, auto-update 없음
- 브라우저 fallback은 privileged desktop 기능을 제공하지 않음
- AI 수정은 한 파일의 전체 replacement 제안이며 자동 실행되지 않음

## 프로젝트 디렉터리 구조

```text
study-builder/
├─ README.md
├─ design.md
├─ docs/
│  └─ development-plan.md
└─ prototype/
   ├─ electron/
   │  ├─ main.mts
   │  ├─ preload.cts
   │  ├─ ipc/
   │  ├─ storage/
   │  ├─ workspace/
   │  ├─ terminal/
   │  ├─ provider/
   │  └─ assistant/
   ├─ src/                  # React Renderer
   ├─ tests/
   │  ├─ unit/
   │  ├─ integration/
   │  ├─ e2e/
   │  └─ docs/
   ├─ worker/               # Sites fallback
   ├─ scripts/
   ├─ electron-builder.yml
   ├─ package.json
   └─ .nvmrc
```
