# 나만의 교재 만들기 — 선행 조사

- 조사일: 2026-11-30 (Asia/Seoul, UTC+9)
- 요청: Corvis가 전달한 승민님 프로젝트 리서치. 읽기 전용.
- 방법: 공개 GitHub 클론·문서 fetch, 웹 검색, 인용 링크 HTTP 확인. 외부 서비스에 글쓰기·스타·포크·이슈/PR·설치는 하지 않음.
- 로컬 클론: `/workspace/repos/study-builder` (depth 1, 읽기 전용)

핵심부터 말하면, 참고 레포 `study-builder`는 **이미 만들어진 학습서를 읽고 Spring Boot 실습을 하는 로컬 Electron 앱**입니다. 주제만 넣으면 맞춤 교재가 나오는 생성 파이프라인은 아직 없습니다. 그래서 런타임(읽기·실습·승인형 AI)은 이 레포를 참고하고, 교재 생성은 새로 설계하는 쪽이 맞습니다.

---

## 1. 참고 레포: VBStreaming/study-builder

- 저장소: [VBStreaming/study-builder](https://github.com/VBStreaming/study-builder)
- 조직 목록: [VBStreaming repositories](https://github.com/orgs/VBStreaming/repositories) (공개 레포 4개: `sample-virtual-controller`, `MM`, `study-builder`, `RECORDS`)
- GitHub 설명: 없음. 토픽 없음. 스타 0, 포크 0.
- 생성: 2026-07-31 14:06 (Asia/Seoul, UTC 2026-07-31T05:06:12Z)
- 마지막 push: 2026-08-10 07:45 (Asia/Seoul, UTC 2026-08-09T22:45:00Z)
- 기본 언어: TypeScript (API languages: TypeScript, JavaScript, CSS, Java, HTML, Shell)
- 라이선스: GitHub `license` 필드 `null`. 저장소에 `LICENSE` 파일 없음. `prototype/package.json`은 `"private": true`이고 license 필드도 없음. 재사용·재배포 전에 별도 확인이 필요합니다.
- 성숙도: macOS 우선 **Electron MVP**. 루트 README와 `docs/development-plan.md`(기준일 2026-07-31, 2026-08-02 피드백 반영) 기준으로 unsigned macOS 패키지와 테스트까지 진행된 상태입니다. `production/`은 prototype을 통째로 복사하지 않고 수직 슬라이스로 옮기는 새 경계이며, 아직 제품 전체를 대체하진 않습니다. 열려 있는 항목은 PR [#1 feat(study-builder): publish production authoring and practice runtime](https://github.com/VBStreaming/study-builder/pull/1) 하나입니다(이슈가 아니라 PR). 이 조사에서는 PR 본문을 깊게 리뷰하지 않았습니다.

### 무엇을 하는 앱인가

로컬 학습서와 실제 코드 Workspace를 한 화면에서 연결하는 Electron 앱입니다. 배포된 학습서를 읽고, 빈 폴더에 Spring Boot 실습 템플릿을 만든 뒤, 허용된 Gradle 검증만 실행할 수 있습니다.

현재 콘텐츠는 **사람이 미리 작성한 자료**입니다.

- Spring Boot 읽기 전용 문서 16개 + 기능 단위 실습 18개
- 경제학 문서 15개
- Spring 원문은 `prototype/resources/course-sources/spring-course/notion/`의 Notion 스냅샷(2026-07-31 일회성 import). 앱 실행 중 Notion을 다시 읽지 않습니다.

AI는 선택입니다. 없어도 위키·파일 편집·실습 생성·환경 진단·터미널은 동작합니다. AI를 쓸 때는 사용자가 OpenAI, Gemini, OpenAI-compatible 서버, 또는 이미 로그인된 Codex CLI 중 하나를 직접 설정합니다(BYOP).

MVP 원칙은 **로컬 우선, 사용자 승인, 기존 파일 비파괴, BYOP**입니다. 로그인, 클라우드 동기화, 협업, 결제, 자동 업데이트는 포함하지 않습니다.

### 스택

`prototype/package.json` (버전 0.1.0) 기준:

- 데스크톱: Electron 43.2.0, electron-builder 26.15.3
- UI: React 19.2.0, Vite 6.4.2, TypeScript 7.0.2
- 편집기·터미널: Monaco 0.56.0, `@monaco-editor/react` 4.7.0, `@xterm/xterm` 6.0.0, `node-pty` 1.1.0
- 테스트: Vitest 4.1.10, Playwright 1.62.0
- Node.js `22.23.1` (`>=22.23.1 <23`)
- 실습: Java 21, Gradle Wrapper 8.14.4(SHA-256 검증), Spring Boot(Web, Data JPA, Validation, H2)

지원 기준으로 인증된 대상은 **macOS unsigned current-architecture 패키지**입니다. Windows·Linux 패키지는 인증하지 않았고, 공증·코드 서명도 없습니다. 브라우저 fallback(`npm run dev`)은 UI 검토용이며 Workspace·PTY·키 저장을 가짜 성공으로 보여 주지 않습니다.

### 아키텍처

루트 README의 구조입니다.

```text
Renderer (React)
    │ window.studyBuilder: 제한된 도메인 API
    ▼
Preload (contextBridge)
    │ 고정 IPC 채널, payload/event 검증
    ▼
Electron Main
    ├─ Local Repository ─ 위키·화면 상태 JSON
    ├─ Workspace Filesystem ─ 승인된 root 내부 CRUD·watch
    ├─ Workspace Template ─ 검증된 Spring Boot ZIP의 비파괴 해제
    ├─ Environment Service ─ JDK·Python·Gradle·Codex 진단
    ├─ PTY Terminal ─ 일회용 승인 토큰·node-pty
    ├─ Provider Adapter ─ OpenAI·Gemini·Custom SSE·Codex JSONL
    └─ Assistant Context Builder ─ 사용자가 승인한 최소 문맥만
```

실습 터미널은 18개 실습 manifest에 등록된 Gradle 명령만 실행합니다. AI 출력은 파일이나 명령을 직접 실행하지 못하고, 수정안은 한 파일의 전체 교체 제안이며 적용은 사용자가 승인합니다. Codex Provider는 `codex exec --json --ephemeral --sandbox read-only`를 임시 디렉터리에서 실행하고, credential 파일은 앱이 읽거나 복사하지 않습니다.

앱 내부 JDT Language Server는 아직 없습니다. Monaco의 정적 Java 지원과 VS Code 확장 권장만 있습니다.

### “파이프라인”과 프롬프트 — 교재 자동 생성이 아님

콘텐츠 파이프라인은 **저자용 빌드 스크립트**입니다. 주제 입력 → 맞춤 교재 생성 흐름은 없습니다.

1. `resources/course-sources/...`에 Markdown과 `course-manifest.json`, `practice-manifest.json`을 손수 작성
2. `npm run build:course`로 Renderer 콘텐츠, Electron seed, 검색 텍스트, 실습 명령 allowlist 생성
3. 시작 템플릿은 `npm run build:templates`로 ZIP 생성
4. 배포 학습서는 앱 안에서 읽기 전용. 런타임 Markdown 가져오기·원문 편집 UI는 노출하지 않음

자세한 스키마는 [prototype/docs/course-authoring.md](https://github.com/VBStreaming/study-builder/blob/main/prototype/docs/course-authoring.md)에 있습니다.

AI 프롬프트도 교재 생성이 아니라 **학습 튜터**용입니다. `prototype/electron/assistant/assistant-service.ts`의 시스템 프롬프트는 아래와 같습니다.

> You are the Study Builder learning tutor embedded in a local-first wiki and programming workspace.  
> Answer in the language used by the learner.  
> Use the selected file, related files, terminal output, and prior conversation provided in the JSON snapshot.  
> Do not pretend that a test failed when no failure appears in the terminal context.  
> Explain the reasoning, relevant project flow, and the smallest useful next action.  
> When suggesting code, respect the existing package structure and project conventions.  
> Only emit a `<study-builder-proposal>` block when a concrete full-file replacement is genuinely useful.  
> Never claim that a file or command was changed or executed; the learner must approve those actions separately.

### 이번 프로젝트와의 거리

| 원하는 기능 | study-builder 현황 |
|---|---|
| 주제 입력 → 맞춤 교재 자동 생성 | 없음. 사전 작성 학습서만 표시 |
| Obsidian vault로 수준·적용 맥락 파악 | 언급·연동 없음 |
| iPad 앱 + 데스크톱 앱 | 데스크톱(Electron, macOS)만. iPad 없음 |
| 코드 작성·테스트·문제 풀이 | 있음. 로컬 JDK + 허용된 Gradle 테스트. 구름IDE 같은 원격 멀티언어 IDE는 아님 |
| 카카오톡 → Obsidian 기술 정리 | 없음 |

가져오기 좋은 것은 **보안 경계(승인, 비파괴 템플릿, allowlist 터미널, BYOP)**, **위키+실습 화면 구조**, **course-manifest / practice-manifest 스키마**, **Spring Boot 시작 템플릿**입니다.

---

## 2. 비슷한 서비스·오픈소스

한 줄 평은 2026-11-30에 해당 페이지/README를 열어 본 기준입니다. 404는 넣지 않았습니다.

### AI 교재·코스 생성

- [textbook-anything](https://github.com/Alchemist-Jo/textbook-anything) — 주제나 슬라이드·논문·노트를 받아 읽히고 풀어 볼 수 있는 교재(HTML/PDF, 예제·연습문제 포함)를 만드는 쪽에 가장 가깝습니다. 소스 기반 설명과 배경 맞춤이 목표이며, 코드 실습 IDE는 아닙니다.
- [Trivium AI](https://github.com/F3LP5/trivium-ai) — 주제 또는 PDF/EPUB로 단계별 코스·퀴즈·시나리오를 만들고, 위키/웹 출처를 쓰며 PDF 책자로 내보낼 수 있습니다. 로컬 모델(Ollama 등)도 염두에 둔 자기주도 학습 도구입니다.
- [LibreTutor](https://github.com/Deriicc/LibreTutor) — 기존 PDF/EPUB/Markdown을 수업 맵으로 바꾼 뒤, 대화형 튜터·평가·연습·채점·학습 일기를 도는 셀프호스트 워크스페이스입니다. “책 → 코스”에는 강하지만, 빈 주제에서 교재를 새로 쓰는 엔진은 아닙니다.
- [OpenMAIC](https://github.com/THU-MAIC/OpenMAIC) — 주제/자료를 멀티에이전트 교실(슬라이드, 퀴즈, 시뮬레이션, PBL)로 바꿉니다. 발표형 수업에 가깝고, 장기 교재·Obsidian 볼트 연동은 핵심이 아닙니다.
- [StudyByte](https://github.com/Saint-Ij/StudyByte) (`Prince-ij/StudyByte`에서 이 주소로 리다이렉트) — 업로드한 PDF 교재를 LLM으로 HTML 코스·퀴즈·기말고사로 바꿉니다. PDF가 있어야 하고, 개인 지식 수준 추론은 약합니다.
- [NotebookLM](https://notebooklm.google.com/) (열면 [notebook.google.com](https://notebook.google.com/)으로 이동) — 업로드한 자료에 근거해 설명·가이드를 만드는 상용 제품입니다. 맞춤 교재 파이프라인이나 JVM 실습 환경은 아닙니다.

### Obsidian과 붙는 학습 도구

- [EngramQuest](https://engramquest.com/) / [커뮤니티 플러그인](https://community.obsidian.md/plugins/engram-quest) — 볼트 노트나 학습 목표로 AI 코스와 퀴즈, FSRS 플래시카드를 만듭니다. “볼트 맥락으로 공부”에 가장 가까운 플러그인입니다.
- [LearnKit](https://community.obsidian.md/plugins/learnkit) — 볼트 안에서 시험·FSRS·학습 분석, 선택적 AI 학습 도우미를 제공합니다. 장문 교재 생성기는 아닙니다.
- [Mentor](https://community.obsidian.md/plugins/mentor) — 로컬 Claude Code를 이용해 가이드 레슨·퀴즈·복습을 돌립니다. Obsidian+에이전트 학습의 참고 사례입니다.
- [Local REST API with MCP](https://community.obsidian.md/plugins/obsidian-local-rest-api) ([저장소](https://github.com/coddingtonbear/obsidian-local-rest-api)) — 데스크톱에서 볼트를 HTTP/MCP로 읽게 해 주는 연동 포인트입니다. 학습 제품은 아니지만, 파이프라인 입력으로 쓰기 좋습니다. (보안상 localhost 또는 Tailscale만 권장하는 편이 안전합니다.)

### 코드 실습·자동 채점 런타임

- [Judge0](https://github.com/judge0/judge0) — 짧은 프로그램 제출·채점 API. Java·Kotlin 포함, 셀프호스트 가능. Spring Boot+Gradle 프로젝트용은 아닙니다. 상세는 6절.
- [E2B](https://docs.e2b.dev/code-interpreting/supported-languages) — Firecracker 기반 클라우드 샌드박스. Java는 기본 지원, Kotlin은 커스텀 템플릿. 상세는 6절.
- [WebContainers](https://webcontainers.io/guides/introduction) — 브라우저 안 Node.js 런타임. Java/Kotlin 실습에는 맞지 않습니다.
- [Piston](https://github.com/engineer-man/piston) — 셀프호스트 가능한 코드 실행 엔진. Judge0보다 가벼운 대안에 자주 쓰입니다. 이번 조사에서 언어 버전표는 Judge0만큼 자세히 대조하지 않았습니다.
- study-builder 자체 — 로컬 JDK에서 허용된 Gradle 테스트만 실행. 보안과 Spring 실습 UX는 이미 잘 맞춰져 있습니다.

상용 구름IDE는 “개인 맞춤 실습 IDE”의 UX 참고 대상이지, 이 조사에서 API·요금을 확인하진 않았습니다.

---

## 3. 교재 생성 파이프라인 제안

혼자 만드는 학생 프로젝트 기준으로, 한 번에 완벽한 자동 교과서를 노리기보다 **사람이 목차를 승인한 뒤 챕터를 안전하게 쌓는 파이프라인**을 권합니다.

### 개인화 입력 (vault + 주제)

주제 예: “MSA 하고 싶다”는 범위가 넓습니다. 파이프라인 앞에 짧은 확인 단계를 두는 것이 좋습니다.

- 목표: Spring Cloud인가, Kubernetes인가, 학교 과제/사이드 프로젝트에 붙일 것인가
- 볼트에서 가져올 것: 해당 주제 관련 노트, MOC/태그, 최근 일지, 이미 아는 Spring/JPA/보안 개념, 적용하려는 프로젝트 메모
- 가져오지 말 것: 볼트 전체, 비밀·계정 정보가 들어 있을 수 있는 노트
- 연동: 데스크톱에서는 볼트 폴더를 직접 읽거나 [Local REST API](https://community.obsidian.md/plugins/obsidian-local-rest-api)를 씁니다. iPad는 공식 Obsidian 앱으로 같은 볼트를 읽는 편이 현실적이고, 생성 작업은 Mac에서 돌리는 구성이 수월합니다.

출력은 “학습자 프로필” 한 장으로 고정하는 것이 좋습니다. 예: 이미 아는 것, 빈 곳, 적용 대상, 원하는 깊이, 제외할 범위.

### 단계

1. **인터뷰·범위 확정**  
   주제와 프로필로 2~5개 질문을 만들고, 답을 받은 뒤에만 목차로 갑니다.

2. **커리큘럼 설계 (사람 승인 게이트)**  
   챕터 목록, 각 챕터의 학습 목표, 선수 지식, 예상 읽기 시간, 실습 유무를 JSON/YAML로 만듭니다. study-builder의 `course-manifest.json` + `practice-manifest.json` 스키마를 그대로 재사용해도 됩니다. **이 단계에서 반드시 사람이 수정·승인**하게 하세요. 틀린 목차를 자동으로 본문까지 쓰면 고치기 어렵습니다.

3. **출처 수집**  
   공식 문서(Spring, Kotlin, PostgreSQL 등)와 사용자가 지정한 자료만 우선합니다. URL, 제목, 접근 시각, 발췌를 출처 레코드로 저장합니다. 검색은 보조이고, 없는 출처를 모델이 지어내지 못하게 합니다.

4. **챕터 생성**  
   승인된 목차 + 출처 발췌 + 학습자 프로필만 넣어 한 챕터씩 씁니다. 권장 구성: 학습 목표, 핵심 개념, 왜 필요한지, 적용 예(가능하면 볼트 속 프로젝트에 맞춰), 코드, 자주 하는 실수, 출처. 한 번에 책을 통째로 쓰지 않습니다.

5. **검증**  
   - 링크 HTTP 확인 (죽은 링크 제거)  
   - 인용 문장이 실제 출처에 있는지 문자열/부분 일치 검사  
   - 두 번째 모델 또는 같은 모델의 ‘비평’ 패스로 과한 단정, 버전 오류, 출처 없는 주장을 표시  
   - 코드 주제면 예제 컴파일/단위 테스트 (6절 샌드박스)

6. **퀴즈·실습 생성**  
   객관식/단답과, Java/Kotlin이면 JUnit 테스트가 있는 빈 구현 파일. study-builder처럼 “바로 실습하기는 빈 파일만 만들고 답안을 채우지 않음”이 학습에 더 맞습니다. 채점 명령은 allowlist로 고정합니다.

7. **내보내기**  
   - Obsidian 볼트: 챕터별 Markdown, 목차 노트, 출처 노트, 퀴즈 노트  
   - (선택) study-builder `course-sources` 형식으로 빌드해 데스크톱 실습 앱에서 열기

### 기술 스택 (혼자 만들기 좋은 쪽)

백엔드는 승민님이 이미 쓰는 **Spring Boot + Kotlin**이 자연스럽습니다.

- 오케스트레이션: [Spring AI 에이전트 패턴 문서](https://docs.spring.io/spring-ai/reference/api/effective-agents.html)의 Orchestrator-Workers, 또는 JetBrains의 Kotlin 에이전트 프레임워크 [Koog](https://docs.koog.ai/why-koog/)
- 구조화 출력: 목차·퀴즈·실습 계약을 JSON 스키마로 고정
- RAG: 볼트 Markdown을 청크로 나누고 임베딩. 처음부터 큰 프레임워크를 쓰지 말고, 로컬 파일 + 간단한 벡터 DB(또는 초기에는 키워드 검색)로도 충분합니다
- 출처 검증: 직접 HTTP 체크 + 발췌 대조. “모델이 찾은 링크”는 반드시 살아 있는지 확인
- 작업 큐: 챕터 생성은 시간이 길므로 비동기 작업 + 진행 상태
- LLM: BYOP (OpenAI 호환, Gemini, 로컬 모델). study-builder와 같은 원칙

초기에 LangGraph 같은 대형 오케스트레이터를 도입할 필요는 없습니다. 단계별 서비스 메서드 + 승인 게이트 + 재실행 가능한 작업 기록이 더 유지보수하기 쉽습니다.

---

## 4. iPad + 데스크톱 스택 비교

목표를 나누는 것이 중요합니다. **교재 읽기**는 iPad의 공식 Obsidian만으로도 되고, **볼트 추론·교재 생성·Gradle 실습**은 Mac이 훨씬 수월합니다. 처음부터 양쪽에 완전한 IDE를 올리는 것은 혼자 하기엔 부담이 큽니다.

| 후보 | iPad | 데스크톱 | Obsidian/파일 | 코드 에디터 | 오프라인 | 혼자 만들기 공수 | 한 줄 |
|---|---|---|---|---|---|---|---|
| 지금 구조 확장: Electron 데스크톱 + 볼트 동기화 + (나중) 가벼운 iPad 클라이언트 | 공식 Obsidian으로 읽기부터 | study-builder가 이미 Electron | Mac에서 볼트 폴더 직접 접근 가능 | 이미 Monaco | 데스크톱 읽기·로컬 JDK 실습은 가능 | 가장 낮음 | **1차로 가장 현실적** |
| [Tauri 2](https://v2.tauri.app/start/) | 공식 모바일 타깃. `tauri ios dev` / `tauri ios build`. iPad 멀티윈도우 문서도 있음 ([Multi-Window on Mobile](https://v2.tauri.app/learn/mobile-multiwindow/)) | macOS/Windows/Linux | [fs 플러그인](https://v2.tauri.app/plugin/file-system/)으로 데스크톱 볼트 접근. iOS는 샌드박스라 사용자가 고른 폴더/북마크가 필요 | 웹뷰에 Monaco/CodeMirror. 모바일 편집 UX는 별도 검증 필요 | 가능하나 iOS 파일 권한은 재실행 시 북마크가 필요할 수 있음 | 중. study-builder React UI를 재사용하기 좋음 | 웹 UI를 유지한 채 iPad까지 가려면 유력 |
| [Flutter](https://docs.flutter.dev/platform-integration/desktop) / [macOS 설정](https://docs.flutter.dev/platform-integration/macos/setup) | 1st-party iOS | 공식 데스크톱 문서가 있는 Windows/macOS/Linux | 데스크톱은 사용자 선택 폴더, iOS는 샌드박스 | 자체 에디터 임베딩이 더 필요(Monaco는 웹 기반) | 강함 | 중~상. 기존 React UI는 다시 짜야 함 | 네이티브 감과 오프라인엔 강함 |
| [Kotlin/Compose Multiplatform](https://kotlinlang.org/docs/multiplatform/supported-platforms.html) (문서 갱신 표기 2025-09-10) | Compose UI **iOS Stable** (문서는 iOS로만 표기, iPad는 iOS 앱으로 배포 가능) | Desktop (JVM) **Stable** | JVM 데스크톱은 파일 접근이 수월, iOS는 샌드박스 | 에디터 임베딩은 직접 만들어야 함 | 강함 | 중~상. 다만 본업 스택(Kotlin)과 잘 맞음 | 공부 가치와 장기 유지에 유리 |
| React Native + [Windows](https://microsoft.github.io/react-native-windows/) + [macOS](https://microsoft.github.io/react-native-macos/) | 공식 타깃은 iOS/Android ([Getting Started](https://reactnative.dev/docs/getting-started)) | macOS/Windows는 Microsoft 확장 | 플랫폼마다 파일 API가 갈라짐 | 웹 에디터 임베딩이 어색할 수 있음 | 가능 | 상. 데스크톱이 본가 경로가 아님 | iPad 앱만 보면 가능하나, 데스크톱 IDE급은 비효율 |
| PWA | Safari에 홈 화면 추가 가능 | 브라우저 | iPad Safari의 임의 폴더(볼트) 접근은 제한적 | 웹 에디터는 가능 | 읽기는 어느 정도, 로컬 JDK는 불가 | 낮음 | 읽기 미리보기용. 실습·볼트 추론의 본체로 쓰긴 어려움 |

**추천:** 지금은 study-builder(또는 그 Electron 골격)로 데스크톱 생성·실습을 만들고, 결과 Markdown을 Obsidian 볼트에 써서 iPad에서는 공식 Obsidian으로 읽게 하세요. 나중에 네이티브 iPad 클라이언트가 필요하면, 기존 React를 살릴 때는 Tauri 2, Kotlin으로 통일할 때는 Compose Multiplatform이 낫습니다.

공통 제약: iPad 앱은 볼트 폴더를 Mac처럼 자유롭게 못 엽니다. 코드 실습(특히 Gradle/Spring)은 기기 안에서 돌리기보다 집 서버(이미 쓰는 Proxmox 등)나 원격 샌드박스가 맞습니다. Monaco의 iPad 터치 UX는 이번 조사에서 재확인하지 못했습니다.

---

## 5. 실습 샌드박스 비교

Java/Kotlin, 특히 Spring Boot처럼 멀티파일+빌드가 있는 과제가 핵심입니다. 브라우저만으로 JVM을 돌리기는 어렵습니다.

| 후보 | 언어 (확인한 것) | 격리 | 비용·운영 | iPad | 셀프호스트 | 한 줄 |
|---|---|---|---|---|---|---|
| 로컬 JDK + allowlist (study-builder 방식) | Java 21 / Gradle 실습에 최적화. Kotlin도 로컬에 설치하면 가능 | 사용자 기기에서 허용된 명령만 실행. 멀티테넌트 격리는 아님 | 추가 과금 없음. JDK 필요 | 직접 실행은 비현실적 | 해당 없음(로컬) | **데스크톱 Spring 실습 1순위** |
| [Judge0](https://github.com/judge0/judge0) | 공개 CE API(`ce.judge0.com/languages`, 2026-11-30 조회): Java JDK 17.0.6(id 91), OpenJDK 13.0.1(62), Kotlin 2.1.10(111), Kotlin 1.3.70(78) 등. 멀티파일 제출 지원 | Linux [Isolate](https://github.com/ioi/isolate) (namespaces/cgroups). 공식 compose는 `privileged: true` | 셀프호스트는 서버비, 관리형(RapidAPI/Cloud)은 유료 | 앱이 API만 호출하면 사용 가능 | 가능. Docker Compose 문서가 있음 | **짧은 퀴즈·함수 단위 채점**에 적합. 통 Spring Boot 프로젝트는 비적합에 가깝음 |
| [E2B](https://docs.e2b.dev/code-interpreting/supported-languages) | 기본: Python, JS/TS, R, **Java**, Bash. Kotlin은 문서에 기본 목록 없음. [커스텀 템플릿](https://docs.e2b.dev/code-interpreting/supported-languages)으로 런타임 추가 가능. Java는 `runCode(..., language: "java")` ([문서](https://docs.e2b.dev/code-interpreting/supported-languages/java)) | 공식 FAQ: “Every sandbox is a [Firecracker](https://firecracker-microvm.github.io/) microVM, not a container.” ([security & compliance](https://docs.e2b.dev/faq/security-and-compliance)) | [Billing](https://docs.e2b.dev/billing): Hobby $0/월 + $100 일회 크레딧, Pro $150/월+사용량. Hobby 최대 연속 1시간·동시 10개, Pro 24시간. 요금 페이지에서 vCPU $0.000014/s, 메모리 $0.0000045/s/GiB도 확인함 | API만 쓰면 iPad 클라이언트에서 호출 가능 | 관리형 클라우드. 셀프호스트 제품으로 보진 않음 | **원격 JVM/Gradle 실습**에 가장 현실적인 상용 선택. Kotlin은 템플릿을 직접 만들어야 함 |
| [WebContainers](https://webcontainers.io/guides/introduction) | **Node.js 앱과 OS 커맨드**. Java/Kotlin 런타임 아님 | 브라우저 탭 안 | 클라이언트 실행이라 서버비는 적지만 상용 API 라이선스는 별도 | 공식 브라우저 지원 페이지(갱신 2026-10)는 데스크톱 Chromium과 Safari 16.4 TP·Firefox(베타)만 명시. 본문에서 iOS/iPadOS를 확인하지 못함. 2023 블로그는 Safari/iOS/iPadOS 지원을 발표한 적 있음 | 브라우저 엔진 | JS 튜토리얼용. 이 프로젝트의 본 실습엔 부적합 |
| [Pyodide](https://pyodide.org/en/stable/) | 브라우저의 CPython(WebAssembly) | 브라우저 | 서버비 없음 | 브라우저만 되면 가능 | 해당 없음 | Python 실습 보조일 뿐, Java/Kotlin 불가 |
| Docker (집 서버/Proxmox) | 이미지나 JDK를 원하는 대로 (Java 21, Kotlin, Gradle) | 컨테이너 격리. 신뢰 낮은 코드를 받을 거면 [gVisor](https://gvisor.dev/)나 Firecracker를 추가로 보는 편이 안전 | 전기·디스크. 사용량 과금은 없음 | 서버 API가 있으면 가능 | 가장 익숙한 셀프호스트 | **집 서버가 있으면 Judge0/E2B보다 Spring 실습에 잘 맞음** |
| [Firecracker](https://firecracker-microvm.github.io/) / [gVisor](https://gvisor.dev/) | 직접 이미지/런타임을 올림 | Firecracker: microVM, 하이퍼바이저 격리. gVisor: 애플리케이션 커널/컨테이너 샌드박스 | 직접 운영 비용. 구현 난이도 높음 | 간접(서버 API) | 가능하나 혼자 구축 난이도 높음 | 보안이 중요해지면 Docker 위에 올리거나 E2B에 위임 |

**추천 조합**

- 데스크톱: study-builder처럼 **로컬 JDK + 허용된 테스트 명령**
- 짧은 퀴즈: 셀프호스트 Judge0 또는 같은 서버의 작은 runner
- iPad·원격: 집 Proxmox의 Docker 워크스페이스(권장) 또는 E2B 커스텀 템플릿(JDK 21 + Gradle + Kotlin)
- WebContainers/Pyodide는 이 프로젝트의 핵심 언어와 맞지 않음

---

## 6. 카카오톡 → Obsidian, 현실적으로 되는 길

원하는 것은 단순 요약이 아니라, 카톡에 올린 아이디어/링크를 **기술 노트(+관련 자료 참조)**로 만드는 일입니다. 병목은 LLM이 아니라 **카톡에서 글을 꺼내는 방법**입니다.

### 되는 길: 공식 대화 내보내기

카카오 고객센터 [대화 내용을 저장하고 싶어요](https://cs.kakao.com/helps_html/1073209354?locale=ko)에 기기별 공식 절차가 있습니다.

- **안드로이드:** 채팅방 → 메뉴(≡) → 설정 → 대화내용 내보내기 → ‘텍스트만 보내기’(이메일) 또는 ‘모든 메시지 내부저장소에 저장’
- **iOS:** 같은 위치의 대화내용 내보내기 → ‘텍스트 메시지만 보내기’(이메일) 또는 ‘모든 메시지 도큐멘트로 저장하기’
- **Windows:** 채팅방 → 메뉴 → 대화 내용 → 대화 내보내기. txt로 저장. `Ctrl+S`도 가능
- **Mac:** 채팅방 → 메뉴 → 채팅방 설정 → 대화 내용 관리 → 대화 내용 저장. 원하는 경로에 txt 저장

도움말에는 톡클라우드 관련 유의사항도 있습니다. 내보내기 화면에서 보이는 “채팅방 저장소”는 톡클라우드 구독 후 이용할 수 있다고 안내합니다. 텍스트 내보내기 자체와 클라우드 저장소를 구분해 읽어야 합니다.

현실적인 루틴:

1. 아이디어·링크를 **나와의 채팅**이나 전용 채팅방에 모은다. (나와의 채팅 메뉴 경로를 따로 공식 도움말로 재확인하진 않았습니다. 다만 공식 내보내기는 “저장할 채팅방”을 여는 방식이라, 그 방이든 다른 방이든 같은 기능을 쓸 수 있습니다.)
2. 공식 내보내기로 txt를 받는다.
3. 파일을 Obsidian 볼트 폴더에 넣고, 스크립트가 링크·아이디어를 파싱한다.
4. 각 링크를 열어 공식 문서·원문을 수집한 뒤, 요약이 아니라 기술 노트 템플릿으로 쓴다. 예: 왜 관심 있는지, 개념, 동작 방식, 내 프로젝트에 어떻게 붙일지, 출처.
5. 관련 자료는 검색+링크 확인 후 출처 목록으로 붙인다.

이메일로 “텍스트만 보내기”를 쓰면 iPad에서도 파일을 받아 볼트에 넣을 수 있습니다. 공유 시트나 iOS Shortcuts로 Obsidian에 바로 넣는 방법은 커뮤니티에 사례가 있으나, **유지되는 공식 숏컷을 이번 조사에서 확인하진 못했습니다.**

내보낸 txt/csv를 노트로 바꾸는 도구로는 Obsidian [Importer의 CSV import](https://obsidian.md/help/import/csv) 등이 있습니다. 카톡 txt 전용 공식 Importer는 확인하지 못했습니다.

### 안 되거나, 기대해선 안 되는 길

- **카카오톡 메시지 API로 개인 채팅을 읽기:** [카카오톡 메시지 문서](https://developers.kakao.com/docs/latest/ko/kakaotalk-message/common)는 사용자가 서비스에서 친구에게 메시지를 **보내는** 흐름(친구 피커, 친구 목록 조회, 발송)을 다룹니다. 개인 채팅방 로그를 읽거나 대화 내용을 내보내는 API는 이 문서에서 확인되지 않았습니다.
- **채널/챗봇 API로 기존 단톡·개인톡을 긁기:** 비즈니스 상담톡/챗봇은 그 채널로 들어온 메시지를 다루는 별도 제품입니다. 이번 조사에서 상담톡 문서를 깊게 보지 않았고, 일반 채팅방 백필 용도로 쓸 수 있다고 확인하지 못했습니다.
- **PC 카카오톡 자동화, 로컬 DB 직접 읽기, 비공식 프로토콜:** [카카오톡 운영정책 — 허용하지 않는 방법에 의한 서비스 이용](https://talksafety.kakao.com/ko/policy/stability/abnormalusage)은 다음을 금지합니다. 비정상 프로그램으로 프로토콜·API를 부정 호출하는 행위, 데이터를 훼손·변경하는 행위, 다른 이용자 개인정보를 부정 수집하는 행위, 프로토콜·API를 악용한 봇·매크로 등을 만들어 유포하는 행위, 보호조치를 무력화하는 행위 등. 프로그램 역분석도 저작권 침해로 명시합니다. 위반 시 이용 제한과 수사 연계 가능성을 안내합니다.

공개 도구 [kakao-wiki](https://github.com/treylom/kakao-wiki)는 공식 내보내기 파일을 파싱하는 `manual` 경로와, macOS에서 공식 내보내기 메뉴를 접근성(osascript)으로 누르는 경로, 실험적인 로컬 DB 경로를 스스로 구분해 적습니다. 파서 자체는 이미 내보낸 파일을 다루는 일이지만, **앱을 자동 조작하거나 DB를 직접 읽는 방식은 운영정책 리스크가 있어 이 프로젝트의 기본 경로로 권하지 않습니다.**

**정리:** 기본은 공식 내보내기(또는 나와의 채팅에 모은 뒤 내보내기) → 볼트 적재 → 링크 수집 → 기술 노트 생성입니다. 실시간 자동 수집은 공식 API로 되지 않는다고 보는 것이 맞습니다.

---

## 7. oh-my-codex (Codex CLI 워크플로 레이어)

이 도구는 설치하지 않았고, 공개 README·문서만 읽었습니다.

- 공식 저장소: [Yeachan-Heo/oh-my-codex](https://github.com/Yeachan-Heo/oh-my-codex)
- 공식 npm 패키지명: `oh-my-codex` (README와 [npm registry `oh-my-codex@0.22.32`](https://registry.npmjs.org/oh-my-codex/latest)에서 확인. 이 환경에서 [npm 웹페이지](https://www.npmjs.com/package/oh-my-codex)는 403이 났습니다.)
- 문서: [Getting Started](https://oh-my-codex.dev/docs/getting-started.html), [Skills](https://oh-my-codex.dev/docs/skills.html), [Ultragoal](https://github.com/Yeachan-Heo/oh-my-codex/blob/main/docs/ultragoal.md)
- 권장 환경: macOS 또는 Linux + Codex CLI. 네이티브 Windows와 Codex App은 기본 경로가 아니라고 README가 명시합니다.
- 요구: Node.js 20+, 설치된 `codex` (`codex --version`), 인증, (팀 런타임 권장 시) tmux

### 설치 (README / Getting Started에서 그대로)

이미 Codex CLI가 있는 경우:

```bash
codex --version
npm install -g oh-my-codex
# Getting Started에는 이어서 omx doctor 도 나옵니다.
omx doctor
```

Codex CLI까지 npm으로 설치하는 경우:

```bash
npm install -g @openai/codex
npm install -g oh-my-codex
```

README는 Homebrew로 이미 `/opt/homebrew/bin/codex`를 쓰는 환경에서 `npm install -g @openai/codex oh-my-codex`를 한 줄로 묶지 말라고 합니다. `EEXIST`가 날 수 있습니다. OMX는 PATH의 동작하는 `codex`만 있으면 됩니다.

설치 후 스모크 테스트 (README):

```bash
omx doctor
codex login status
omx exec --skip-git-repo-check -C . "Reply with exactly OMX-EXEC-OK"
```

프로젝트에 붙일 때:

```bash
omx setup --scope project --merge-agents
```

사용자 전역만 설정할 때:

```bash
omx setup --scope user
```

권장 실행 예 (README). `--madmax`는 Codex `--dangerously-bypass-approvals-and-sandbox`의 별칭이라, 신뢰하는 환경에서만 쓰라고 적혀 있습니다.

```bash
omx --worktree=feat/task --madmax --xhigh
```

### ultra 계열과 plan

README가 말하는 표준 워크플로는 `$deep-interview` → `$ralplan` → `$ultragoal`입니다. `$autopilot`이 이 체인을 감독하는 오케스트레이터입니다. 각 단계는 따로 호출할 수 있습니다.

Codex 세션 안에서 README가 예시로 드는 호출:

```text
/goal Create a safe authentication refactor plan, implement it, and verify login, logout, and refresh-token behavior.

$deep-interview "clarify the authentication change"
$ralplan "approve the auth plan and review tradeoffs"
$ultragoal "turn the approved plan into durable Codex goals"
```

다른 예시:

```text
$plan "approve the checkout bug-fix plan and review tradeoffs"
$ultragoal "execute the approved checkout fix with checkpoint evidence"
```

역할 구분 (README·Skills 문서):

- `$plan` — 선택적 계획/clarification (`--interview` 모드 있음). `$deep-interview`의 별칭이 아님
- `$ralplan` — 아키텍처·타당성·합의 계획. 계획 산출물에서 끝남
- `$ultragoal` — 승인된 계획의 **내구성 있는 멀티 골 실행**. 상태와 원장은 `.omx/ultragoal/` (`brief.md`, `goals.json`, `ledger.jsonl`)
- `$team` — 한 스토리를 병렬 레인으로 실행할 때만
- `$ultraqa` — Skills 문서에 “test/verify/fix loop”로 설명
- `$code-review` — 머지 준비 리뷰

폐기(Skills: OMX 0.21에서 제거, 한동안 sunset stub):

- `$ralph` → `$ultragoal`
- `$ultrawork` → `$team`
- `$ralph-init` → `$ultragoal`

즉 “ultra plan”에 해당하는 현재 기능은 계획 단계의 `$plan`/`$ralplan`과 실행 단계의 `$ultragoal`(그리고 검증 루프 `$ultraqa`)입니다. 예전 `$ralph` 루프를 찾으면 `$ultragoal`을 보면 됩니다.

### 루프 실행 방법

README나 Ultragoal 문서에서 `omx loop` 같은 단일 명령은 확인하지 못했습니다. 공식 실행 루프는 스킬 문서에 이렇게 적혀 있습니다 ([ultragoal SKILL.md](https://raw.githubusercontent.com/Yeachan-Heo/oh-my-codex/main/plugins/oh-my-codex/skills/ultragoal/SKILL.md)):

> Repeat until `omx ultragoal status` reports all goals complete:

계획 생성:

```sh
omx ultragoal create-goals --brief "Ship the feature in three safe milestones"
omx ultragoal create-goals --brief-file docs/my-brief.md
cat docs/my-brief.md | omx ultragoal create-goals --from-stdin
omx ultragoal create-goals --codex-goal-mode per-story --brief "Use one Codex goal context per story"
```

다음 골 시작/재개:

```sh
omx ultragoal complete-goals
```

한 스토리를 끝내고 증거와 함께 체크포인트한 뒤, 다시 `complete-goals`를 반복합니다. 중간 스토리(aggregate 모드) 체크포인트 예:

```sh
omx ultragoal checkpoint --goal-id G001-example --status complete --evidence "npm test passed; docs updated" --codex-goal-json ./get-goal.json
```

실패 후 재시도:

```sh
omx ultragoal checkpoint --goal-id G001-example --status failed --evidence "blocked on missing credential"
omx ultragoal complete-goals --retry-failed
```

상태 확인:

```sh
omx ultragoal status
omx ultragoal status --codex-goal-json ./get-goal.json
omx ultragoal status --json
```

기본 모드는 aggregate입니다. Codex에는 계획 전체의 목표 하나가 걸리고, OMX가 G001/G002 스토리 상태를 원장에 남깁니다. 에이전트는 `complete-goals`가 인쇄하는 핸드오프를 따라 `get_goal` / 필요할 때만 `create_goal`을 호출하고, 마지막 스토리에서 품질 게이트를 통과한 뒤에야 `update_goal({status: "complete"})`를 호출합니다. OMX는 Codex의 `/goal clear`를 대신 호출하지 않습니다.

---

## 8. 확인하지 못한 것 / 조사 한계

- study-builder는 depth 1 클론이라 전체 커밋 히스토리는 보지 못했습니다. GitHub API 기준 생성일과 마지막 push만 확정했습니다.
- PR #1의 변경 범위·머지 여부는 열기만 했고 리뷰하지 않았습니다.
- 라이선스가 명시되지 않아, 코드 재사용 가능 여부는 저장소 소유자에게 확인해야 합니다.
- Judge0 셀프호스트 이미지의 언어 버전이 공개 CE API(2026-11-30)와 완전히 같은지는 확인하지 못했습니다.
- Judge0 멀티파일 제출로 Spring Boot+Gradle이 실제로 끝까지 도는지는 실행해 보지 않았습니다. API 설계상 짧은 제출용이라 부적합하다고 보는 판단입니다.
- E2B Kotlin 커스텀 템플릿의 구체 레시피는 공식 기본 언어 목록에 없어, 직접 만들어야 한다고만 적었습니다.
- WebContainers의 **현재** iPad/iOS 지원 여부는 공식 브라우저 지원 페이지(2026-10) 본문에서 확인하지 못했습니다. 2023년 발표와 현재 문서가 다릅니다.
- Flutter 데스크톱 페이지는 200이지만 본문이 클라이언트 렌더라 “stable” 문구를 추출하지 못했습니다. 공식 문서 URL만 근거로 썼습니다.
- Compose Multiplatform 문서의 플랫폼 안정성 표 갱신일은 2025-09-10입니다. 조사일 기준으로 더 최근 변경이 있는지는 이 페이지만으로는 모릅니다. 문서에 “iPad”라는 단어는 없고 “iOS Stable”만 있습니다.
- npmjs.com 웹페이지는 이 환경에서 403이었습니다. 패키지 존재와 버전은 registry API로 확인했습니다.
- README가 가리키는 `https://yeachan-heo.github.io/oh-my-codex-website/` 는 이 환경에서 500이 나와 인용하지 않았습니다. `https://oh-my-codex.dev/` 는 200이었습니다.
- 카카오 상담톡/오픈빌더로 “채널에 보낸 아이디어만” 수집하는 설계는 문서를 충분히 확인하지 못해 단정하지 않았습니다.
- iOS Shortcuts·공유 시트로 카톡→Obsidian을 자동화하는 공식·유지되는 레시피는 확인하지 못했습니다.
- 구름IDE, NotebookLM의 요금·API, EngramQuest의 세부 생성 품질은 깊게 벤치마크하지 않았습니다.
- oh-my-codex의 `omx loop` 명령은 문서에서 찾지 못했습니다. 루프는 `complete-goals` 반복입니다.

---

## 9. 링크 점검 메모

조사일 2026-11-30, `curl`로 따라가며 상태를 봤습니다. 본문에 남긴 링크는 200대를 확인한 것입니다. 예외·참고:

- `https://www.npmjs.com/package/oh-my-codex`: 403 (봇 차단으로 보임). registry는 확인.
- `https://yeachan-heo.github.io/oh-my-codex-website/`: 500. 미인용.
- `https://e2b.dev/pricing`: 200으로 본문을 읽었으나 자동 검사기가 소프트 404 문자열을 한 번 잡았습니다. 요금의 1차 근거는 [docs.e2b.dev/billing](https://docs.e2b.dev/billing)입니다.
- `https://developers.kakao.com/docs/latest/ko/kakaotalk-message/common` → `https://developers.kakao.com/docs/ko/kakaotalk-message/common`
- `https://notebooklm.google.com/` → `https://notebook.google.com/`
- `https://github.com/Prince-ij/StudyByte` → `https://github.com/Saint-Ij/StudyByte`
- 시도 후 버린 404: `https://v2.tauri.app/develop/ios/`, `https://v2.tauri.app/start/platforms/ios/`. iOS 개발은 [Develop](https://v2.tauri.app/develop/)과 [Prerequisites](https://v2.tauri.app/start/prerequisites/)를 사용했습니다.
