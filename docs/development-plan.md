# Study Builder Electron MVP 개발 계획

> 상태: **피드백 P0/P1 구현·실습 검증 계약·회귀 QA 완료, unsigned macOS 릴리스 후보 검증 완료**
>
> 기준일: 2026-08-06 · 대상: macOS 우선의 로컬 Electron 제품

### 2026-08-02 피드백 구현 결과

| 영역 | 현재 결과 |
| --- | --- |
| 위키 | 경제학과 Spring 학습서를 저장 데이터로 렌더링하고 배포 콘텐츠는 읽기 전용으로 통일했다. 경제학 선택 문장 질문은 설정된 Provider의 실제 스트리밍 응답을 사용한다. |
| 학습 UI | 기본 가이드 집중 화면, `01`~`18` 축약 내비게이션과 hover/focus 설명, 단일 관련 파일 동선, Terminal 접기·닫기 구분을 반영했다. |
| 파일 | 탐색기의 새 파일과 실습 대상 파일은 답안 템플릿 없이 빈 파일로 생성한다. |
| 개인 위키 | 배포 강의 원문은 읽기 전용으로 유지하고, 사용자 문서는 실제 revisioned IPC를 통해 Markdown 가져오기·블록 편집·저장·삭제·재시작 복원을 제공한다. |
| 실습 계약 | 18개 단위에 산출물, 최소 2개 요구사항과 최소 2개 완료 기준을 정의하고 course build에서 검증한다. 16개 command 단계에는 실제 JUnit 검증 클래스가 시작 템플릿에 포함되며, 참조 완성 프로젝트에서 모두 통과한다. |
| Provider | Main에서 모델 목록을 조회하고 Provider metadata에 추론 강도를 저장한다. API Key는 Renderer로 반환하지 않는다. |
| 회귀 QA | TypeScript 통과, Vitest 46 files·240 tests, Sites 4 tests, Electron E2E 56 tests를 retry 0으로 통과했다. 1440·1280·1024 실제 Electron 캡처를 현재 기본 화면으로 갱신했다. |
| 패키징 | macOS arm64 unsigned `.app`·DMG·ZIP 생성, ASAR 6,521 entries와 native `node-pty`·Spring 템플릿 감사, 패키지 실행·재시작 Smoke Test 1개를 통과했다. |

manifest가 참조하는 16개 단계별 Spring 검증 클래스는 시작 템플릿에 포함되어 있다. 시작 템플릿에서 아직 구현하지 않은 단계가 실패하는 것은 의도된 학습 계약이며, 학습자가 코드를 작성한 뒤 해당 검증 명령으로 완료를 확인한다. 2단계 관찰 실습은 명령 성공과 비어 있지 않은 실습 노트 저장을 함께 요구한다. classpath 기반 Eclipse JDT Language Server 통합은 아직 없으며 현재는 Monaco의 정적 Java 지원과 템플릿의 VS Code 확장 권장으로 제한한다.

### 2026-07-31 실행 결과

Notion 피드백과 Figma `125:2`(Wiki), `118:2`(Learning)를 다시 대조한 뒤 다음 작업을 완료했다.

| 영역 | 현재 결과 |
| --- | --- |
| 창·탭 | 중복 브랜드를 제거하고 빈 title bar drag, 닫을 수 있는 탭 drag 재정렬, 고정 Home 탭을 구현했다. |
| 탐색 | `Cmd/Ctrl+K`가 현재 보이는 검색창을 열고 Wiki 문서와 Workspace 파일을 실제 데이터로 필터링한다. |
| Home | 고정 사용자·서가·최근 활동을 제거하고 로컬 repository의 학습서, 진행률, 최근 학습, Workspace 상태를 표시한다. |
| Wiki | 모든 문서를 공통 block renderer로 표시한다. 2026-08-02 제품 결정에 따라 배포 학습서는 읽기 전용이며 런타임 가져오기·편집 UI는 노출하지 않는다. |
| Learning | 선택 Workspace, 환경 진단, 현재 단계와 파일을 표시하며 위키 저장 노트는 고정 문구가 아닌 실제 터미널 실행 요약을 사용한다. |
| Provider | OpenAI, Gemini, OpenAI-compatible(로컬 loopback 포함), Codex CLI Auth와 공통 redacted renderer 계약을 제공한다. |
| 배포 | package 이름·버전·설명·작성자와 Figma 책 glyph 기반 macOS 아이콘을 추가했다. unsigned `.app`의 metadata, icon, native PTY와 template 포함을 확인했다. |
| 운영 정책 | `docs/privacy.md`, `docs/release.md`에 로컬 저장·AI 외부 전송·crash 정책·채널·서명/공증 전환·롤백을 기록했다. |

남은 외부 의존 작업은 Apple Developer 자격 증명이 필요한 Developer ID 서명과 notarization이다. 자동 업데이트는 서명된 공개 릴리스와 HTTPS 업데이트 저장소가 준비될 때 함께 도입하며 현재 MVP 제외 범위를 유지한다.

### 최종 검증

2026-07-31 현재 작업 트리의 추적 파일을 기준으로 재실행한 결과다.

| 검증 | 결과 |
| --- | --- |
| 개발 실행 | `npm run dev:desktop` 성공, Vite `127.0.0.1:5173` 응답과 Electron Main process를 확인한 뒤 정상 정리 |
| TypeScript | `npm run typecheck` 통과 |
| Unit·Integration | Vitest 34 files, 193 tests 통과 |
| Sites 계약 | Node test 4개 통과 |
| Electron E2E | Playwright 42 tests 통과, retry 0 |
| 시각·접근성 | 1440×900, 1280×800, 1024×768 baseline과 geometry·keyboard·status 검증 통과 |
| Production build | `npm run build:desktop` 통과. Monaco 중심의 500 kB 초과 chunk 경고는 남음 |
| Packaging | `npm run package:mac`으로 macOS arm64 DMG·ZIP 생성 성공 |
| Package audit | ASAR 6,515 entries, native `node-pty`, Spring template, metadata와 icon 확인. 금지 파일 없음 |
| Packaged smoke | unsigned `.app` 직접 실행, 위키·Workspace·Provider·터미널·재시작 복원 흐름 1 test 통과 |
| Lint | 저장소에 lint script가 없어 실행 대상 없음. TypeScript·테스트·`git diff --check`로 대체 |

패키지는 의도적으로 unsigned/notarized 상태이며 공개 배포 준비 완료로 간주하지 않는다.

## 0. 상용화 기준선과 피드백 반영

2026-07-30에 `study-builder-operational-providers.zip`의 20개 선행 커밋을 현재
`main`에 fast-forward로 반영했다. ZIP 원본의 마지막 커밋은 `03e796c`이며,
가져온 뒤 macOS 경로 및 운영 흐름 회귀를 `ca74cbe`, `797dafb`에서 보정했다.
기준선 검증 결과는 Vitest 190개, Electron E2E 40개, TypeScript 검사,
desktop production build 통과다. 사용자 소유 `.omo` 변경과 ZIP 원본은
커밋에서 제외했다.

상용화 요구사항의 출처는 Notion 피드백
`3ad6e559a650802984bde7a33d2645c5`와 기존 Figma/감사 이미지다. 다음 순서로
진행한다.

| 우선순위 | 목표 | 완료 조건 |
| --- | --- | --- |
| P0 | 하드코딩 런타임 제거 | Wiki와 Learning 화면이 저장 문서·선택 workspace·명시적 초기 샘플만 사용한다. 특수 문서 ID에 따른 고정 렌더링과 선택하지 않은 문맥/팝업을 제거한다. |
| P0 | 실제 Wiki 데이터 흐름 | 모든 문서를 같은 block renderer로 표시하고 목차를 block에서 생성한다. Markdown 가져오기는 사용자가 고른 UTF-8 `.md`만 허용하고 크기 제한·오류 처리를 둔다. |
| P0 | 기존 조작 완결 | 표시된 버튼은 실제 동작하거나 비활성 이유를 제공한다. 저장 실패, 미저장 변경, 삭제 확인, 빈 상태를 실제 저장소 흐름으로 검증한다. |
| P0 | 창·탭·탐색 일관성 | 중복 로고를 제거하고 title bar 전체 drag 영역, 탭 재정렬, Wiki/Practice 공통 탐색을 하나의 규칙으로 맞춘다. |
| P0 | 디자인 기준 합의 | 현재 ZIP Wiki와 기존 승인 이미지의 8.4% 차이를 임계값 완화로 숨기지 않는다. Figma/최신 승인 화면 중 기준을 확정한 뒤 baseline을 갱신한다. |
| P1 | block 편집 완결 | heading/paragraph/code/table별 생성·편집, drag reorder, table 행·열 조작, source 연결을 저장 데이터로 제공한다. |
| P1 | Provider 확대 | 현재 OpenAI-compatible adapter를 기준으로 Gemini API-key adapter와 로컬 provider를 추가하되 renderer 계약은 유지한다. |
| P2 | 배포 운영 | package metadata·아이콘·crash/privacy·릴리스 문서는 완료했다. 서명·공증은 Apple 자격 증명 준비 뒤 수행하며 자동 업데이트는 공개 배포 인프라와 함께 도입한다. |

P0 단계에서는 새 상태 프레임워크나 데이터베이스를 도입하지 않는다. 이미
구현된 versioned JSON repository, typed IPC, workspace grant, `safeStorage`,
OpenAI-compatible adapter를 재사용한다.

## 1. 근거와 현재 상태

이 문서는 현재 작업 트리와 다음 근거를 기준으로 한다. 아래 표의 2026-07-29
항목은 구현 전 기준선 기록이며, 실제 현재 상태는 위 상용화 기준선을 우선한다.

| 근거 | 현재 확인한 사실 | 계획에 반영한 결정 |
| --- | --- | --- |
| `prototype/package.json` | React 19 + Vite 브라우저 프로토타입이다. `build`, `test:sites`만 있고 Electron/TypeScript/Vitest/Playwright/패키징 스크립트는 없다. | 기존 렌더러를 유지하고 Electron 경계만 추가한다. |
| `prototype/src/StudyBuilderApp.jsx` | 라우터 없이 로컬 `screen`, `savedNote` 상태로 Home/Wiki/Learning을 전환한다. | 상태 프레임워크를 추가하지 않고 작은 서비스/상태 어댑터로 이 흐름을 영속화한다. |
| `prototype/src/practice/PracticeScreen.jsx`, `CodeWorkspace.jsx` | 파일 트리·코드·터미널·Agent 결과가 목 데이터와 `setTimeout`에 의존한다. | 실제 작업공간/Monaco/PTY/스트리밍으로 교체하되 UI 승인 경계는 보존한다. |
| `prototype/AGENTS.md` | Sites 빌드 계약, 공유 시각 체계, 패널 리사이즈, 1024px 파일 트리 표시가 제품 제약이다. | `npm run build`, Sites 워커/테스트를 보존하고 파일 트리를 1024px에서도 숨기지 않는다. |
| `design.md` | Paper/Rust 시각 토큰, 56px 헤더, 한국어 접근성, 1024px에서 파일 트리 168px 유지가 최신 결정이다. | 새 데스크톱 기능이 기존 화면을 재설계하지 않도록 한다. |
| `research/learning-mode/handoff.md` | 상태 모델, 15단계 학습 흐름, 승인 경계, 기존 감사 이미지가 있다. 단, 1024px 파일 트리 숨김은 과거 표기다. | handoff의 상태/흐름은 보존하되 **1024px 숨김 규칙은 폐기**하고 `design.md`/`AGENTS.md`의 최신 규칙을 적용한다. |
| `.figma-state/study-builder-learning-v1.json` | Figma 파일 `HdxjSbLGMouLWHXKd5K50G`와 화면/컴포넌트 노드가 등록되어 있다. | 노드 의미와 화면 상태를 시각 QA의 비교 기준으로 쓴다. |

### 현재 기준선 결과

2026-07-29에 실제 실행한 결과다. 이것은 Electron 기능의 통과가 아니라 기존 브라우저/Sites 프로토타입의 기준선이다.

| 실행 위치 | 명령 | 결과 | 산출물/관측값 |
| --- | --- | --- | --- |
| `prototype/` | `npm run test:sites` | 통과 | Node test 4개 통과, 실패 0개 |
| `prototype/` | `npm run build` | 통과 | Vite 성공, `dist/client/index.html`, `dist/server/index.js`, `dist/.openai/hosting.json` 존재 |
| `prototype/` | `npm run typecheck`, `npm run test`, `npm run build:desktop`, `npm run test:e2e`, `npm run package:dir`, `npm run package:mac` | 아직 실행 불가 | 해당 npm script와 구현 도구가 아직 없다 |

### Git 기준선 이슈

현재 `main`은 `379e8bc Initial commit`만 추적한다. `.figma-state/`, `.omo/`, `audit*/`, `design*.md`, `prototype/`, `research/`, `untitled.md`는 미추적이다. 따라서 기능 구현 전에 아래 순서를 지킨다.

1. 이 계획 문서만 독립적으로 커밋한다. 다른 미추적 파일을 stage하지 않는다.
2. `.gitignore`를 추가한 뒤, 기존 프로토타입·설계·감사 자료를 별도 baseline 커밋으로 가져온다. `node_modules/`, `dist/`, `release/`, `.env*`, `.omo/evidence/`는 절대 포함하지 않는다.
3. 그 뒤에만 Electron 기능 커밋을 시작한다. `untitled.md`는 0바이트인지 검증한 뒤 baseline에서 제외한다.

권장 초기 커밋 메시지:

```text
docs(plan): add Study Builder Electron MVP development plan
chore(baseline): import Study Builder prototype and design evidence
```

## 2. MVP 범위

### 포함

- 현 React/Vite, 한국어 문구, Home/Wiki/Learning 정보 구조, Sites 빌드 계약을 유지한 macOS 우선 Electron 앱
- 격리된 main/preload/renderer 경계와 좁고 타입화된 IPC
- 버전 관리·원자적 JSON 앱 상태, 위키 노트, 마지막 학습 위치 및 패널 구성의 재시작 복구
- 사용자가 네이티브 폴더 선택기로 부여한 **하나의** 작업공간 안의 트리 탐색, UTF-8 텍스트 열기/수정/충돌 안전 저장
- Monaco light editor, 명시적 명령 승인 뒤의 단일 PTY/xterm 실행, 취소·리사이즈·종료 정리
- OpenAI 호환 `/chat/completions` SSE 공급자 profile 설정 UI, `safeStorage` 비밀 보관, 확인 가능한 제한 문맥의 Agent 도움. AI Diff Review의 `적용`은 제안 텍스트를 Monaco 버퍼에만 복사해 dirty로 표시하며, 디스크 쓰기는 별도의 일반 Save 승인에만 따른다.
- 단위/통합/실제 Electron Playwright/시각 접근성/패키지 검사와 unsigned macOS 패키지

### 제외

- 계정, 로그인, 클라우드 동기화·협업·결제·텔레메트리
- 자동 명령 실행, AI 자동 파일 변경/패치 적용, AI가 추가 문맥을 고르는 기능
- 범용 쉘, 다중 작업공간, 파일 생성·이름변경·삭제, Git GUI, LSP/디버거/전체 IDE
- 플러그인 마켓, 다중 공급자 추상화, OAuth, 업데이트 서버
- Windows/Linux 인증 배포, 코드 서명, 공증, 자동 업로드
- SQLite/ORM/백엔드 서버: MVP의 관계와 동시성 요구에는 과하다.

## 3. 목표 아키텍처와 책임

```text
React renderer (기존 UI, 화면 상태, 명시적 사용자 승인)
        │ window.studyBuilder: capability-specific wrapper만 노출
Sandboxed preload (입력/출력 타입 경계, unsubscribe 제공)
        │ 고정 IPC channel + sender/origin 검사
Electron main (검증, 권한, 부작용, 오류 정규화, 수명 관리)
   ├── JSON storage / repository
   ├── workspace + file service
   ├── PTY approval + terminal service
   ├── provider config + safeStorage vault + SSE client
   └── assistant context builder
```

| 계층 | 책임 | 금지 |
| --- | --- | --- |
| Renderer | 기존 화면·한국어 상태 표현, Provider Settings/승인 UI, 결과 표시, 브라우저 fallback | Node/Electron/raw IPC 접근, 절대 경로·명령 문자열 전달, 비밀/네트워크 호출 |
| Preload | 선언된 API만 안전하게 invoke/subscribe하고 unsubscribe 반환 | `ipcRenderer` 또는 일반 `send`/`invoke` 노출 |
| Main/IPC | sender/main-frame/origin·payload·권한·상태 전이 검증, 정상화 결과, 모든 수명 정리 | 스택/비밀/raw provider body/무제한 호스트 경로를 renderer에 노출 |
| Storage | versioned JSON, atomic replace, backup/corrupt recovery | API 키, 전체 작업공간, 무제한 터미널 로그 저장 |
| Workspace/File | main이 부여한 canonical root 안에서만 파일 정책 시행 | renderer 루트 신뢰, symlink 탐색, 무제한/바이너리/비밀 파일 처리 |
| Terminal | 정확한 승인 tuple의 단일 PTY 실행 | `shell: true`, 문자열 보간, 승인 없는 실행, 제공자 비밀 상속 |
| Provider/Assistant | 안전 URL/비밀/제한 SSE, 승인된 문맥과 bounded proposal을 제공 | renderer 호출, 자동 IPC 효과, 디스크 자동 쓰기/명령/문맥 확장 |

Electron 창은 `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`를 사용한다. 로컬 Vite 개발 origin 또는 패키지 내 `dist/client/index.html`만 로드하며, popup/새 창/외부 navigation/download를 거부한다. CSP는 개발 중 loopback Vite/WebSocket만 허용하고 provider endpoint를 renderer CSP 예외로 만들지 않는다.

## 4. 데이터 저장 정책

| 데이터 | 위치/형식 | 이유와 복구 |
| --- | --- | --- |
| 책·위키·학습 위치·레이아웃·선택 작업공간 메타데이터·선택 파일·제한된 실행 요약 | `app.getPath("userData")/study-builder/` 아래 `schemaVersion: 1` JSON | 관계가 단순한 MVP라 SQLite보다 작은 변경이다. 같은 디렉터리 temp write → flush/close → `.bak` rotate → atomic rename; 읽기 검증 실패 시 원본은 `.corrupt-<timestamp>`로 보존하고 유효 backup 또는 seed로 복구한다. |
| 공급자 profile name/type/base URL/model/default 등 메타데이터 | 별도 JSON | 여러 profile과 하나의 default를 보관하되 API 키와 분리해 검색·로그·백업 노출을 줄인다. MVP에는 임의 추가 header가 없다. |
| 공급자 API 키 | `safeStorage` 암호문 blob | OS 연동 암호화를 쓰며 평문 JSON/로그에는 남기지 않는다. 암호화 불가 시 영구 저장을 `UNAVAILABLE`로 거부하고, 사용자가 명시적으로 선택한 경우 해당 프로세스 메모리에만 둔다. |
| 작업공간 파일 | 사용자가 선택한 canonical 작업공간 | 앱 저장소로 복사하지 않는다. 파일 내용은 필요한 현재 텍스트 파일만 한도 내 처리한다. |
| PTY/Agent 세션 | 메모리 | 요청/창 종료에 취소·정리한다. 전체 transcript, prompt, response는 저장하지 않는다. |

쓰기 요청은 하나의 promise chain으로 직렬화한다. 알 수 없는 schema version은 파일을 덮어쓰지 않고 `UNAVAILABLE`을 반환한다. 첫 실행 seed는 현재 Spring/economics 프로토타입의 공개 콘텐츠에서만 만들며, 테스트는 실제 userData가 아닌 주입한 임시 루트를 쓴다.

## 5. IPC 계약

공통 결과는 항상 아래 둘 중 하나다. renderer-visible 오류에 stack, key, Authorization, provider raw body, 작업공간 밖 절대 경로를 넣지 않는다.

```ts
type IpcResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: { code: ErrorCode; message: string; retryable: boolean } };

type ErrorCode =
  | "INVALID_INPUT" | "CANCELLED" | "PERMISSION_DENIED" | "NOT_FOUND"
  | "CONFLICT" | "IO_ERROR" | "PROCESS_ERROR" | "PROVIDER_ERROR" | "UNAVAILABLE";
```

**권위 원본:** 아래 method name/channel/수치 bound는 `.omo/plans/electron-mvp.md`의 **Authoritative preload API contract**에 맞춘다. `electron/ipc/contracts.cts`가 각 method/channel/field/bound/prerequisite/error/unsubscribe의 실행 원본이다. 최신 MVP 범위 결정으로 Provider Settings는 `name`, 고정 `type`, `baseUrl`, `model`, `apiKey`만 받고 임의 추가 header는 제외한다. `window.studyBuilder`는 아래 method/event 외에는 노출하지 않는다.

모든 요청 최상위 object는 exact-key allowlist로 검사하며, sender main frame/origin과 state prerequisite를 확인한 뒤에만 서비스를 호출한다. ID는 `^[A-Za-z0-9_-]{1,64}$`, 사용자 이름 1–80 Unicode, title 1–200, `relativePath`는 1–1,024자(absolute/drive/UNC/NUL 금지)다. 단 `workspace.tree({ relativePath: "" })`만 grant root 나열을 뜻하는 유일한 빈 경로 예외다. file path, assistant/proposal path, root가 아닌 tree descendant path는 모두 비어 있으면 안 된다. 텍스트 2 MiB 이하, tree 20 levels/10,000 entries, prompt 16,000자 이하, terminal 20–400 cols·5–200 rows, provider URL 2,048자, model 1–200, API key 8,192자, revision은 음이 아닌 safe integer다.

| Capability / 정확한 preload method | Fixed IPC channel / 요청 → 성공 응답 | 검증·선행 상태 | 허용 오류/권한 범위 |
| --- | --- | --- | --- |
| `workspace.pick()` | `sb:workspace:pick`; 없음 → grant metadata 또는 `null` | dirty buffer/process/stream 전환 중이 아님; main native picker가 canonical grant 생성 | dialog cancel은 success-`null`, 그 외 `IO_ERROR`; 창당 하나의 root |
| `workspace.tree({ relativePath, maxDepth: 20 })` | `sb:workspace:tree` → bounded tree entries | `relativePath: ""`는 grant root listing일 때만 허용; descendant는 1–1,024자, canonical containment, `lstat`/`realpath`, symlink 비탐색, ignored/secret/generated path 제외 | `INVALID_INPUT`, `PERMISSION_DENIED`, `NOT_FOUND`, `IO_ERROR`; root 안만 |
| `file.read({ relativePath })` | `sb:file:read` → `{ relativePath, content, revision }` | canonical grant, supported UTF-8 text, 2 MiB cap | `INVALID_INPUT`, `PERMISSION_DENIED`, `NOT_FOUND`, `IO_ERROR` |
| `file.write({ relativePath, content, expectedRevision, confirmed: true })` | `sb:file:write` → `{ relativePath, revision }` | dirty editor + 명시 Save confirmation + revision match + atomic write | `INVALID_INPUT`, `PERMISSION_DENIED`, `NOT_FOUND`, `CONFLICT`, `IO_ERROR`; create/rename/delete/autosave 없음 |
| `terminal.approve({ commandId, display, executable, args })` | `sb:terminal:approve` → `{ approvalToken, expiresAt }` | CommandApproval confirmed, canonical workspace, active PTY 없음; args ≤32·각 ≤1,024 | `INVALID_INPUT`, `PERMISSION_DENIED`, `CONFLICT`; approved exact tuple만 |
| `terminal.start({ approvalToken, cols, rows })`, `resize({ sessionId, cols, rows })`, `cancel({ sessionId })` | `sb:terminal:start`, `sb:terminal:resize`, `sb:terminal:cancel` → session value | matching one-use unexpired approval / owned active session; no shell, size 20–400×5–200 | start: `INVALID_INPUT`/`PERMISSION_DENIED`/`CONFLICT`/`PROCESS_ERROR`; resize: `INVALID_INPUT`/`NOT_FOUND`/`PROCESS_ERROR`; cancel은 idempotent |
| `terminal.onData(listener)`, `onExit(listener)` | `sb:terminal:data` (`chunk` ≤64 KiB), `sb:terminal:exit` (`summary` ≤64 KiB) → synchronous idempotent unsubscribe | owning session ID만 filter; exit event exactly once | window teardown에서 모두 unsubscribe/cancel; replay 없음 |
| `provider.list()` | `sb:provider:list` → `hasKey`/`maskedKey`만 가진 redacted metadata list | app ready; API key bytes는 절대 renderer 반환 안 함 | `IO_ERROR`, `UNAVAILABLE`; main만 secret/network 보유 |
| `provider.save({ id?, name, type: "openai-compatible", baseUrl, model, apiKey?, persistKey, sessionOnlyConfirmed })` | `sb:provider:save` → redacted metadata | add/edit confirmed; Provider Settings 필드는 name/fixed type/base URL/model/API key뿐이며 추가 header는 MVP 밖; safeStorage unavailable이면 session-only confirmation 필요 | `INVALID_INPUT`, `CONFLICT`, `IO_ERROR`, `UNAVAILABLE`; profile add/edit 저장 |
| `provider.test({ providerId, requestId })`, `cancelTest({ requestId })` | `sb:provider:test`, `sb:provider:cancel-test` → `{ requestId, latencyMs, model }` / `{ requestId, cancelled }` | saved provider+usable key; test timeout 15초; owned request | test: `INVALID_INPUT`/`NOT_FOUND`/`PROVIDER_ERROR`/`UNAVAILABLE`; cancelTest idempotent |
| `provider.setDefault({ providerId })`, `remove({ providerId, confirmed: true })` | `sb:provider:set-default`, `sb:provider:remove` → redacted metadata / `{ providerId }` | saved provider / delete confirmation; 필요 시 replacement default 선택 | setDefault: `INVALID_INPUT`/`NOT_FOUND`/`IO_ERROR`; remove: `INVALID_INPUT`/`NOT_FOUND`/`CONFLICT`/`IO_ERROR` |
| `provider.replaceKey({ providerId, apiKey, persistKey, sessionOnlyConfirmed })`, `clearKey({ providerId, confirmed: true })` | `sb:provider:replace-key`, `sb:provider:clear-key` → redacted metadata (`clearKey`면 `hasKey: false`) | replace/clear confirmation; unavailable encryption이면 session-only explicit confirmation | replace: `INVALID_INPUT`/`NOT_FOUND`/`IO_ERROR`/`UNAVAILABLE`; clear: `INVALID_INPUT`/`NOT_FOUND`/`IO_ERROR` |
| `assistant.preview({ relativePath, prompt })`, `start({ previewToken, requestId })`, `cancel({ requestId })` | `sb:assistant:preview`, `sb:assistant:start`, `sb:assistant:cancel` → preview manifest/byteCount, request id, cancelled | non-empty selected supported text path + bounded latest run; unchanged preview snapshot + default provider/key + context confirmation | preview: `INVALID_INPUT`/`PERMISSION_DENIED`/`NOT_FOUND`/`UNAVAILABLE`; start: `INVALID_INPUT`/`PERMISSION_DENIED`/`CONFLICT`/`PROVIDER_ERROR`/`UNAVAILABLE`; cancel idempotent |
| `assistant.onChunk(listener)`, `onEnd(listener)` | `sb:assistant:chunk` (chunk ≤64 KiB, total ≤2 MiB), `sb:assistant:end` (optional proposal `{ relativePath, baseRevision, replacement }` ≤2 MiB) → synchronous idempotent unsubscribe | owned request, monotonic sequence, exactly one `completed\|cancelled\|failed` end event | late/duplicate chunks 무시; proposal은 Diff Review 표시용 텍스트일 뿐 IPC 효과 없음 |
| `appState.get/update`, `wiki.list/get/create/update/remove/savePracticeNote` | `sb:app-state:*`, `sb:wiki:*` fixed channels | expected revision, block/document/note/run summary limits, preview/delete confirmation | schema/app data만; transient dialog/stream/PTY handle 제외 |

`assistant`의 proposal은 **Diff Review confirmed `적용` 후 Monaco editor buffer에만 복사**된다. 이때 `agentState=applied`는 *editor-buffer-applied, not persisted*를 뜻하고 dirty marker를 켠다. 디스크는 원래 revision token으로 `file.write(..., confirmed: true)`를 별도로 승인하기 전까지 byte-for-byte unchanged다. 그 Save가 stale이면 `CONFLICT`이며 disk와 dirty buffer를 모두 보존한다.

오류 매핑은 malformed/unknown/empty/absolute/NUL/over-bound input=`INVALID_INPUT`, traversal/symlink/outside/ignored-secret/sender-origin/missing approval=`PERMISSION_DENIED`, missing owned resource=`NOT_FOUND`, stale revision/active collision/changed preview=`CONFLICT`, filesystem=`IO_ERROR`, PTY=`PROCESS_ERROR`, provider HTTP/network/protocol=`PROVIDER_ERROR`, OS encryption/config/native capability unavailable=`UNAVAILABLE`이다. request/session event subscription은 소유 window와 ID를 filter하고 synchronous idempotent unsubscribe를 반환하며, app/window teardown은 소유 request/process를 취소한다.

## 6. 디자인과 Figma 보존 기준

Figma file key는 `HdxjSbLGMouLWHXKd5K50G`다. 구현·QA에서 아래 노드를 상태 의미의 기준으로 사용한다.

| 종류 | 보존할 노드 |
| --- | --- |
| 데스크톱 frame | `118:2` default, `120:106` failure Agent, `120:2104` diff, `120:2276` success |
| 반응형 frame | `123:2` 1280, `123:188` 1024, `129:2` handoff QA |
| 핵심 component | `113:1892` file tree, `113:1901` editor tab, `113:1910` bottom panel, `114:27` command approval, `114:40` diff, `114:57` Save-to-Wiki |
| 사용자 흐름 screen | `125:2` wiki start부터 `126:1458` wiki saved까지, 반응형 `127:1676`, `127:4418`, `127:4502`, `127:4586` |

다음은 불변이다.

- Home은 개인 학습서 서가, Wiki는 읽기/편집, Learning은 같은 시각 언어의 실습 작업공간이다. 위키형 학습서는 Learning 진입점을 노출하지 않는다.
- 56px 헤더, Paper/Rust/light editor/soft terminal, 한국어 copy, 2px rust focus ring, status의 아이콘+텍스트+표면 처리를 유지한다.
- 패널은 mouse resizable이고 `role="separator"`와 방향키 8px 조절 및 reset을 제공한다. 패널 변경이 파일·코드·실행 결과·Agent를 초기화하면 안 된다.
- 1440/1280/1024에서 파일 트리는 항상 보인다. 특히 1024×768은 nav 56px rail, guide 260px compact, file tree 최소 168px를 유지하고, 에디터 폭이 부족하면 nav/guide를 먼저 축소한다.
- `research/learning-mode/handoff.md`의 예전 “1024 file tree hidden” 문구는 역사 기록일 뿐 구현 기준이 아니다. 최신 `design.md`와 `prototype/AGENTS.md`가 우선한다.

## 7. 단계별 구현 계획

각 단계는 구현과 최소 실패 테스트를 같은 커밋에 넣는다. 경로는 예상 변경 대상이며, 완료 전에는 존재를 주장하지 않는다.

### Phase 1 — 출처 고정과 도구체인

| 목표 | 예상 대상 파일 | 테스트/완료 기준 | 주요 위험과 회피 | 커밋 |
| --- | --- | --- | --- | --- |
| 계획을 단독 기록하고 기존 미추적 자산을 깨끗한 baseline으로 편입 | `docs/development-plan.md`, `.gitignore`, `.figma-state/**`, `audit/**`, `audit-alignment/**`, `design*.md`, `prototype/**`, `research/**` | plan-only commit의 파일 목록이 문서 한 개; baseline 후 `npm ci && npm run build && npm run test:sites`, Sites 4/4 및 세 dist artifact | generated/secret/`node_modules`를 baseline에 넣는 위험: stage 목록·`git ls-tree` 검사 | `docs(plan): add Study Builder Electron MVP development plan`; `chore(baseline): import Study Builder prototype and design evidence` |
| Sites 계약을 유지한 최소 desktop/typecheck/test 도입 | `prototype/package.json`, lockfile, `.nvmrc`, `tsconfig*.json`, `vitest.config.mjs`, `playwright.config.mjs`, `scripts/dev-electron.mjs` | Node 22.23.1 pin; `typecheck`, `test`, `build:desktop`, `dev:desktop`, `test:e2e`, `package:dir`, `package:mac` 추가; 기존 build/test:sites green | Vite/Sites build를 Electron build로 바꾸는 위험: `build` script 의미를 불변으로 검사 | `build(desktop): add Electron TypeScript and test toolchain` |

### Phase 2 — 신뢰 경계

| 목표 | 예상 대상 파일 | 테스트/완료 기준 | 주요 위험과 회피 | 커밋 |
| --- | --- | --- | --- | --- |
| IPC contract, validator, safe error를 단일 원본으로 정의 | `electron/ipc/contracts.cts`, `validate.ts`, `errors.ts`, `src/electron-api.d.ts`, `tests/unit/ipc-contracts.test.ts` | valid normalization; extra/missing field, path, enum, size, URL negative tests; renderer에 raw Electron/Node import 없음 | generic IPC가 권한 우회가 되는 위험: capability별 method만 노출 | `feat(ipc): define narrow validated desktop capabilities` |
| isolated Electron shell과 preload 구성 | `electron/main.mts`, `preload.cts`, `ipc/register-handlers.ts`, `ipc/security.ts`, `services/create-services.ts`, `tests/unit/electron-security.test.ts`, `tests/e2e/shell.spec.ts` | real Electron에서 Home load, Node globals 없음, popup/navigation/untrusted sender 거부 | sandbox/IPC listener 누수: preferences와 window-close cleanup을 unit+E2E로 검사 | `feat(desktop): add isolated Electron shell and preload` |

### Phase 3 — 앱 데이터와 재시작 복구

| 목표 | 예상 대상 파일 | 테스트/완료 기준 | 주요 위험과 회피 | 커밋 |
| --- | --- | --- | --- | --- |
| schema v1 atomic JSON store | `electron/storage/app-schema.ts`, `json-store.ts`, `seed-data.ts`, `tests/unit/json-store.test.ts` | first seed, update, restart, serialized writes, backup rotation, corrupt primary/backup recovery; unknown schema는 overwrite 안 함 | 손상 데이터 무음 손실: `.corrupt-*` 보존 후 validated backup/seed 복구 | `feat(storage): persist versioned app data atomically` |
| books/wiki/note/navigation/layout 영속화 | `electron/storage/app-repository.ts`, `src/services/app-service.js`, `src/hooks/useStudyBuilderState.js`, Home/Wiki/Practice, repository/E2E tests | preview cancel은 mutation 0, 승인 note는 한 번 저장; Electron restart 복구; `window.studyBuilder` 없는 Sites fallback 유지 | failed write 뒤 optimistic state 손실: 성공 상태 전이만 저장하고 오류 시 prior state 유지 | `feat(wiki): persist books notes and learning position` |

### Phase 4 — 작업공간, 편집기, 승인된 터미널

| 목표 | 예상 대상 파일 | 테스트/완료 기준 | 주요 위험과 회피 | 커밋 |
| --- | --- | --- | --- | --- |
| canonical 단일 workspace grant와 path policy | `electron/workspace/workspace-policy.ts`, `workspace-picker.ts`, `tests/unit/workspace-policy.test.ts` | relative valid path; absolute/traversal/NUL/sibling-prefix/symlink/hidden secret/size/entry cap 거부 | renderer supplied root 또는 symlink escape: main dialog + `lstat`/`realpath` containment만 신뢰 | `feat(workspace): enforce canonical local folder grants` |
| 실제 tree + Monaco + revision-safe save | `electron/workspace/workspace-service.ts`, `src/services/workspace-service.js`, `ProjectFileTree.jsx`, `CodeWorkspace.jsx`, CSS, workspace unit/E2E tests | open/edit/save clears M only after confirmation; external change returns `CONFLICT` and disk bytes 보존; 1024 tree ≥168px | silent overwrite: revision token과 atomic same-directory write; create/delete/autosave 미구현 | `feat(editor): connect workspace tree and conflict-safe editing` |
| exact approval PTY/xterm | `electron/terminal/approval-store.ts`, `terminal-service.ts`, renderer terminal service/Practice, `tests/integration/terminal-service.test.ts`, `tests/e2e/terminal.spec.ts` | approval 전 spawn 0; exact argv one-use, real exit 기반 status, cancel/resize/cleanup; fake timer 제거 | shell injection·token replay·orphan process: executable+args, reduced env, one PTY/window, bound expiry token | `feat(terminal): run explicitly approved workspace commands` |

### Phase 5 — 공급자 비밀과 제한된 Agent

| 목표 | 예상 대상 파일 | 테스트/완료 기준 | 주요 위험과 회피 | 커밋 |
| --- | --- | --- | --- | --- |
| `ProviderSettingsDialog` + encrypted OpenAI-compatible profile/SSE | `electron/provider/{provider-config,secret-vault,sse-parser,openai-compatible}.ts`, `ipc/register-provider-handlers.ts`, `src/services/provider-service.js`, `src/settings/ProviderSettingsDialog.jsx`, CSS, header, provider unit/integration/E2E tests | UI는 profile 목록과 `name`/고정 `OpenAI 호환`/base URL/model/API key form만 제공; `추가`·`저장`·`연결 테스트`·`기본값으로 설정`·확인 `삭제`·key replace/clear를 검증한다. safeStorage 불가 시 persistent save는 막고 명시 `이 세션에서만 사용` 확인 후 main memory만 쓴다. unsafe URL, masked key, split SSE, `[DONE]`, malformed/401/429/500/timeout/cancel도 검증한다. | key leak/unsafe endpoint: main fetch만 사용, metadata/key 분리, HTTPS/loopback allowlist, raw key 저장 없음, redaction | `feat(provider): secure OpenAI-compatible provider settings` |
| preview-confirmed scoped assistant + Diff Review buffer apply | `electron/assistant/{context-builder,assistant-service}.ts`, `src/services/assistant-service.js`, `AgentPanel.jsx`, `CodeWorkspace.jsx`, Practice CSS/unit/E2E tests | sent bytes equal preview; 128 KiB cap; secret/binary/outside exclusion; cancel/supersede/window close. confirmed `적용`은 replacement를 Monaco buffer+`M` marker에만 넣고 disk hash는 그대로여야 하며, 후속 일반 Save만 disk/revision을 바꾼다. | model output becoming authority: proposal/command은 inert; Diff Review, normal conflict-safe Save, CommandApproval은 별도 gate | `feat(agent): stream user-approved bounded learning context` |

### Phase 6 — 상태 통합과 실제 데스크톱 QA

| 목표 | 예상 대상 파일 | 테스트/완료 기준 | 주요 위험과 회피 | 커밋 |
| --- | --- | --- | --- | --- |
| documented state machine과 독립 승인 경계 통합 | `src/state/learning-state.js`, `StudyBuilderApp.jsx`, Home/Wiki/Practice, `learning-state.test.ts`, `learning-flow.spec.ts` | 15-step flow; impossible skip (`idle → passed`, confirmed Diff Review 없는 apply, separate editor Save 없는 `applied → persisted`, preview 없는 note mutation) 거부; mode/panel switch가 unrelated state 보존 | 다섯 gate(command, assistant context, Diff Review buffer apply, editor Save/revision, Save-to-Wiki)를 합치는 위험: 별도 state transition과 cleanup prompt | `feat(app): unify durable learning and approval state` |
| deterministic real Electron E2E/recovery | `tests/e2e/helpers/electron-app.ts`, `recovery.spec.ts`, other e2e specs, Playwright config | temp userData/workspace, 2회 연속 `npm run test:e2e`, 0 retry, no internet/key/orphan process; 모든 privileged capability happy+failure path | browser-only/직접 service 테스트로 위장: renderer → preload → main 왕복만 완료 증거로 인정 | `test(desktop): cover privileged Electron flows end to end` |
| Figma-aligned visual/a11y QA | `tests/e2e/visual-accessibility.spec.ts`, 필요한 `src/**/*.css/jsx` | 1440×900/1280×800/1024×768 full-window Electron screenshot; geometry, focus, reduced motion, labels, no overflow; 1024 tree 보임 | screenshot 맞추려고 UX 퇴화: design token/keyboard/status assertion을 함께 둔다 | `fix(ui): preserve Figma learning surfaces in Electron` |

### Phase 7 — 배포, 문서, 정리

| 목표 | 예상 대상 파일 | 테스트/완료 기준 | 주요 위험과 회피 | 커밋 |
| --- | --- | --- | --- | --- |
| unsigned macOS package와 content audit | `electron-builder.yml`, package/lock, `scripts/inspect-package.mjs`, `tests/e2e/packaged.spec.ts` | `CSC_IDENTITY_AUTO_DISCOVERY=false npm run package:dir && npm run package:mac`; unpacked `.app`, DMG, ZIP; native PTY load; forbidden files 없음 | native PTY ABI/secret/audit inclusion: asar/unpack inspect + temp userData packaged smoke | `build(release): package unsigned macOS desktop MVP` |
| 운영 문서와 잔여 debt 정리 | `prototype/README.md`, `tests/docs/readme-commands.test.mjs`, `design.md` | 문서의 npm commands가 실제 script와 일치; key/local path/TODO 없음; unsigned/not-notarized ceiling 명시 | 구현 전 기능을 문서화하는 위험: shipped state만 기록 | `docs(desktop): document local security and release workflow` |
| proven-unused mock만 제거하고 전체 회귀 | Practice mock paths/CSS, `.gitignore`, regression tests | clean `npm ci && npm run typecheck && npm run test && npm run test:sites && npm run build && npm run build:desktop && npm run test:e2e && npm run package:dir && npm run inspect:package`; Sites contract 유지 | seed/browser fallback까지 삭제하는 위험: import trace와 fallback test 후 최소 삭제 | `refactor(desktop): remove obsolete prototype runtime mocks` |

## 8. 검증, 패키징, 롤백

### 테스트 층

| 층 | 목적 | 필수 시나리오 |
| --- | --- | --- |
| Unit/Vitest | contract, validation, atomic store, path policy, provider parser, state machine | malformed IPC, traversal/symlink, stale save, corrupt JSON, unsafe URL, SSE parsing |
| Integration/Vitest | PTY/provider의 실제 경계 | deterministic fixture exit/cancel/resize, fake local SSE server, safeStorage injection |
| Existing `node:test` | Sites handoff 불변성 | asset serve, SPA fallback, API/write denial, required files 4개 |
| Playwright Electron | renderer-preload-main 신뢰 경계와 15-step 사용자 흐름 | restart, picker cancel, denied path, conflict, approval/pass/fail/cancel, Provider Settings add/save/test/default/replace/clear/delete/session-only, assistant Diff Apply→dirty buffer→별도 Save, no Node/popup |
| Visual/a11y Electron | Figma/design fidelity | 1440/1280/1024, tree visibility, keyboard/focus/`Esc`, separators, reduced motion, icon+text status, no overflow |
| Package smoke | unsigned macOS artifact | app launch, storage round trip, native PTY, no forbidden content, clean child-process shutdown |

각 단계의 로그/스크린샷은 active ulw attempt의 `currentAttemptDir` 아래 `task-<n>-<slug>.*`로 기록한다. ulw가 없을 때만 `.omo/evidence/`를 사용한다. 기존 evidence/report는 신뢰하지 말고 같은 명령을 재실행해 생성한 artifact로만 통과를 주장한다.

최종 gate는 다음 네 가지가 모두 승인될 때다: plan compliance/evidence audit, full security/code review, real Electron manual QA, design/scope fidelity review. 단순 브라우저 스크린샷이나 단위 테스트만으로 데스크톱 완료를 주장하지 않는다.

### 패키징 정책

- macOS 현재 architecture용 unsigned `dir`, DMG, ZIP만 생성한다. `CSC_IDENTITY_AUTO_DISCOVERY=false`로 실행한다.
- package에는 `dist/client/**`, `dist/electron/**`, production 의존성/필수 native PTY만 넣는다. tests, source, audit/research, `.figma-state`, env/key, userData, Sites server artifact는 제외한다.
- code signing/notarization/Gatekeeper-ready 배포는 MVP 밖이다. 업로드/공개 배포도 하지 않는다.

### 롤백과 복구

| 상황 | 즉시 조치 | 데이터 보존 |
| --- | --- | --- |
| JSON primary 손상 | primary를 `.corrupt-<timestamp>`로 이동하고 validated `.bak` 또는 seed로 recover | 손상 바이트와 last-known-good backup 모두 유지 |
| 저장 충돌 | `CONFLICT` 표시, 디스크 외부 변경을 보존, 편집기 unsaved text 유지 | overwrite 금지 |
| PTY/stream 실패 또는 화면/작업공간 변경 | 해당 PTY/AbortController/listener만 cancel·dispose, 다른 state는 보존 | 앱 상태에 transcript/prompt를 남기지 않음 |
| package/native PTY 문제 | 이전 green commit으로 되돌린 뒤 `npm ci`, package inspect, packaged smoke 재실행 | release는 git ignore; userData를 package에 포함하지 않음 |
| 보안 regressions | release 생성/배포를 중단하고 capability를 disable/revert; renderer 노출·path·key 로그를 우선 차단 | 키는 평문 저장하지 않고, 필요한 경우 사용자가 provider key를 교체 |

## 9. 위험 등록부

| 위험 | 수준 | 조기 탐지 | 완화/완료 기준 |
| --- | --- | --- | --- |
| 미추적 baseline에 생성물·비밀이 섞임 | 높음 | stage/tree scan | plan-only → baseline-only 순서, `.gitignore`, `git ls-tree` negative scan |
| Renderer가 Node/IPC/파일시스템에 닿음 | 높음 | security unit + real Electron global check | sandboxed preload와 fixed capability만 허용 |
| path traversal/symlink로 workspace 밖 접근 | 높음 | policy negative suite | main picker canonical grant, relative path, `lstat`/`realpath`, symlink 미탐색 |
| stale write로 사용자 데이터 손실 | 높음 | external-change E2E | revision token, `CONFLICT`, atomic temp rename, overwrite 금지 |
| command injection/approval replay/orphan PTY | 높음 | approval/terminal integration + process teardown | exact argv, no shell, one-use bound token, one process/window, cancel cleanup |
| API key/provider body가 저장·로그·패키지에 노출 | 높음 | redaction tests, ripgrep/package audit | safeStorage blob, metadata 분리, main-only fetch, no raw error/body |
| AI 제안이 실제 파일/명령 효과가 됨 | 높음 | malicious suggestion E2E | text-only rendering; Monaco save와 CommandApproval을 독립 유지 |
| native PTY가 Electron ABI/패키지에서 실패 | 중간 | clean install + package smoke | Node pin, native rebuild, unpack/asar inspect, packed app smoke |
| 1024px file tree가 과거 handoff 기준으로 숨음 | 중간 | visual geometry test | latest design rule을 test assertion으로 고정: 168px 이상 visible |
| 기존 Sites 배포 계약 훼손 | 중간 | existing 4 `node:test` + build artifacts | `npm run build` 의미와 worker/scripts/tests를 보존 |
| JSON schema/backup recovery가 실제 userData를 오염 | 중간 | injected temp root unit/E2E | root/clock DI, real userData 금지 |

## 10. 최종 완료 정의

- 모든 포함 범위가 구현되고, 제외 범위는 추가되지 않는다.
- clean install에서 browser/Sites, typecheck, unit/integration, Electron E2E, visual/a11y, package/inspect/smoke가 모두 통과한다.
- 재시작, corrupt recovery, outside-workspace attempt, stale write, unapproved command, unsafe provider, cancelled assistant가 안전하게 동작함을 **실제 Electron artifact**로 증명한다.
- 1440/1280/1024 Electron 화면에서 Home/Wiki/Learning의 Figma/design 의미, 접근성, 1024px visible file tree가 보존된다.
- Git 이력은 plan-only → baseline-only로 시작하고, 이후 각 논리 단계는 테스트와 함께 atomic Conventional Commit으로 남는다.
