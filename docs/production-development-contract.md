# Study Builder 프로덕션 개발 계약

이 문서는 Study Builder를 이어서 개발하는 사람과 AI 에이전트가 가장 먼저 따라야 하는 제품 개발 계약이다.

Study Builder의 개발 목표는 화면 시연용 프로토타입이 아니라 사용자의 실제 학습 자료, 로컬 파일, 실행 프로세스와 AI Provider를 안전하게 다루는 배포 가능한 Electron 데스크톱 제품이다. 저장소의 애플리케이션 경로가 역사적인 이유로 `prototype/`이라는 이름을 사용하지만, 이 이름은 구현 품질이나 완료 기준을 낮추는 근거가 아니다.

현재 빌드가 곧바로 공개 상용 배포 준비를 마쳤다는 뜻은 아니다. 서명·공증, 자동 업데이트 등 남은 릴리스 작업은 사실대로 미완료라고 기록한다. 다만 앞으로 추가하거나 수정하는 기능은 처음부터 실제 제품 경로, 실패 처리, 데이터 보존, 보안과 패키징을 기준으로 구현한다.

## 1. 최우선 원칙

1. 사용자가 보는 데이터와 상태는 실제 저장소, 선택한 Workspace, 실행 결과 또는 사용자가 입력한 값에서 나온다.
2. 버튼은 실제 기능을 실행하거나 실행할 수 없는 이유를 설명한다. 클릭 후 성공한 것처럼 보이기만 하는 동작을 만들지 않는다.
3. 개발 편의를 위해 런타임 데이터를 하드코딩하거나 `setTimeout`으로 성공을 연출하지 않는다.
4. Renderer는 파일 시스템, 프로세스, Electron 객체, raw IPC와 Provider Secret에 직접 접근하지 않는다.
5. 저장·삭제·덮어쓰기·명령 실행·AI 전송은 사용자의 명시적인 선택과 검증된 Main Process 경계를 거친다.
6. 기능 완료는 실제 Electron에서의 동작, 실패 경로, 재시작 복원과 패키지 환경을 검증한 뒤에만 선언한다.
7. 검증하지 않은 동작, 공개 배포 준비, 외부 서비스 연결을 완료했다고 표현하지 않는다.

## 2. 하드코딩 금지의 정확한 의미

금지 대상은 런타임에서 실제 사용자 상태처럼 보이는 고정 데이터와 가짜 실행 결과다.

### 금지되는 구현

- 고정된 학습서 목록, 최근 학습 기록, 진행률 또는 완료 체크를 Renderer 컴포넌트에 직접 넣기
- 특정 문서 ID나 챕터 번호에만 반응하는 별도 화면을 만들고 저장 데이터를 우회하기
- Workspace를 선택하지 않았는데 파일 트리, 파일 내용 또는 터미널 출력을 예시 값으로 표시하기
- 실제 파일을 읽거나 쓰지 않고 편집·저장 성공 Toast만 표시하기
- 실제 프로세스를 실행하지 않고 타이머로 빌드·테스트 성공 상태 만들기
- 테스트 종료 코드와 검증 결과 없이 단계 완료 또는 학습 진도 올리기
- Provider 요청 없이 미리 작성한 AI 답변을 스트리밍처럼 표시하기
- Provider API Key를 소스, `.env` 예시 값, localStorage, 일반 JSON 또는 로그에 넣기
- 오류를 삼키고 빈 배열, 빈 문자열 또는 성공 응답으로 바꾸기
- 브라우저 fallback에서 파일, PTY, Secret 저장 같은 Electron 전용 기능을 성공한 것처럼 흉내 내기
- 테스트용 fixture나 mock server를 production bundle의 런타임 분기로 사용하기

### 허용되는 고정 값

아래 값은 제품 규칙이나 빌드 입력이므로 하드코딩된 사용자 데이터와 다르다.

- IPC payload 크기, 파일 크기, timeout과 같은 검증 상한
- Provider 유형, 오류 코드, 허용 명령 ID와 같은 프로토콜 상수
- 디자인 토큰, 접근성 label과 사용자 안내 문구
- `course-manifest.json`과 Markdown 원문에서 빌드된 배포 학습 콘텐츠
- 버전이 있는 첫 실행 seed. 단, 실제 사용자 데이터와 구분되고 이후 저장소가 소유해야 한다.
- 테스트 파일 안에만 존재하며 production import graph에 포함되지 않는 fixture와 mock

새 상수를 추가할 때는 “제품 규칙인가, 실제 사용자 상태를 대신하는 값인가?”를 판단한다. 두 번째라면 저장소나 실제 서비스 흐름으로 옮긴다.

## 3. 브라우저 fallback은 제품 구현이 아니다

`prototype/src/services/app-service.js`에는 브라우저에서 레이아웃과 읽기 흐름을 확인하기 위한 메모리 기반 fallback이 있다. 이 경로는 Electron 제품 기능의 완료 증거가 아니다.

- 새 privileged 기능을 browser memory API에 구현하지 않는다.
- Workspace, 파일, 환경 진단, 터미널, Provider와 AI는 브라우저에서 `UNAVAILABLE`을 반환하거나 데스크톱 앱이 필요하다고 안내한다.
- 브라우저에서 동작한 UI만으로 파일 저장, Secret 보관, PTY 실행 또는 재시작 복원을 검증했다고 주장하지 않는다.
- 기존 메모리 sample을 확장하기보다 실제 Electron 경로와 temp userData 기반 E2E를 우선한다.
- 브라우저 검토 경로가 필요하면 “샘플”임을 분명히 표시하고 제품 데이터와 혼동되지 않게 한다.

## 4. 제품 아키텍처와 책임

```text
Renderer (React)
    │ 사용자 입력과 화면 상태
    │ window.studyBuilder의 명시적 도메인 함수만 호출
    ▼
Preload (contextBridge)
    │ 고정 IPC 채널
    │ 요청·이벤트 검증과 listener 소유권
    ▼
Electron Main
    ├─ Repository       userData 저장·백업·복구·migration
    ├─ Workspace        승인 root 내부 파일 CRUD·watch·revision
    ├─ Template         빈 폴더 확인·archive 검증·rollback
    ├─ Environment      실제 실행 파일과 버전 진단
    ├─ Terminal         승인 토큰·PTY·출력·종료 정리
    ├─ Provider         설정·Secret·연결 테스트·응답 정규화
    └─ Assistant        승인 문맥·스트리밍·취소·Diff 제안
```

| 영역 | Source of Truth | 실제 구현 경로 | 완료 증거 |
| --- | --- | --- | --- |
| 앱·학습 위치 | versioned app state | `electron/storage/`, `src/hooks/useStudyBuilderState.js` | 재시작 후 같은 상태 복원 |
| 위키 | 저장된 문서와 빌드된 강의 source | `electron/storage/`, `src/wiki/` | CRUD 또는 읽기 전용 정책과 충돌 검증 |
| Workspace | 사용자가 시스템 dialog에서 승인한 canonical root | `electron/workspace/`, `src/services/workspace-service.js` | 실제 임시 폴더 왕복과 root 이탈 차단 |
| 편집기 | 디스크 파일 content와 revision | `src/practice/CodeWorkspace.jsx`, Workspace IPC | 외부 변경 충돌 시 원본 보존 |
| 실습 환경 | 실제 JDK·Gradle·템플릿 파일 | `electron/environment/`, `electron/workspace/workspace-template.ts` | 빈 폴더 생성, 실행, 실패 rollback |
| 터미널 | Main이 소유한 실제 PTY | `electron/terminal/` | 승인, 출력, 종료 코드, 취소와 자식 정리 |
| 진도 | 해당 단계 검증 명령의 성공 결과 | course practice 계약과 app repository | 화면 이동만으로 증가하지 않음 |
| Provider | 사용자가 저장한 redacted metadata와 Main의 Secret | `electron/provider/` | 연결 성공·실패·취소, Renderer key 비노출 |
| AI | 사용자가 승인한 context manifest와 Provider stream | `electron/assistant/`, `src/services/assistant-service.js` | 미리보기, revision 재검증, 스트리밍과 취소 |

## 5. 실제 데이터와 저장 정책

### 앱 내부 데이터

Electron `app.getPath("userData")/study-builder/` 아래 versioned JSON 저장소를 사용한다. 저장 계층은 임시 파일 기록, flush, backup rotation과 atomic rename을 담당한다. 손상된 데이터는 덮어쓰지 않고 별도 파일로 보존한 뒤 유효한 backup 또는 seed로 복구한다.

Schema를 바꿀 때는 다음을 함께 구현한다.

1. 이전 버전 fixture
2. 명시적 migration
3. migration 실패 시 원본 보존
4. 재시작 복원 테스트
5. downgrade 또는 미지원 version 처리

### Workspace 데이터

Workspace 파일은 앱의 `userData`로 복사하지 않는다. 사용자가 선택한 원본 폴더에서만 작업한다.

- 모든 Renderer 경로는 상대 경로다.
- Main에서 canonical root, parent, symlink와 traversal을 다시 검증한다.
- 텍스트·크기·민감 파일 정책을 적용한다.
- 쓰기와 이름 변경은 revision 충돌을 확인한다.
- 삭제는 확인 후 OS 휴지통을 우선한다.
- 최근 Workspace에는 복원에 필요한 최소 정보만 저장하고 Renderer에 절대 경로를 불필요하게 노출하지 않는다.

### Provider Secret

- API Key는 Main에서만 사용한다.
- macOS `safeStorage`가 사용 가능할 때만 암호화해 영구 저장한다.
- 암호화할 수 없으면 평문 저장으로 fallback하지 않는다.
- 사용자가 명시적으로 승인한 경우에만 process memory의 session-only key를 사용한다.
- Provider 목록 응답에는 key 원문 대신 `hasKey` 같은 등록 여부만 포함한다.

## 6. 기능을 구현하는 방법

### 6.1 실제 흐름을 먼저 추적한다

UI를 수정하기 전에 다음 왕복 경로를 끝까지 확인한다.

```text
사용자 이벤트
→ React component/hook
→ Renderer service
→ window.studyBuilder
→ Preload method
→ IPC contract와 Main validator
→ domain service/repository
→ 실제 파일·프로세스·Provider
→ 정규화된 성공 또는 오류
→ 사용자에게 다음 행동을 설명하는 UI
```

같은 문제를 여러 컴포넌트에서 막지 말고 모든 호출이 지나는 가장 좁은 공통 경계에서 원인을 수정한다.

### 6.2 정상·실패·복원을 한 작업으로 다룬다

새 기능에는 최소한 다음 상태가 필요하다.

- 시작 전 또는 데이터 없음
- 진행 중
- 실제 성공
- 취소
- 사용자가 해결할 수 있는 실패
- 외부 변경 또는 revision 충돌
- 앱 종료·재실행 후 복원
- Workspace나 외부 의존성이 사라진 상태

성공 UI부터 만들고 실패와 복원을 나중으로 미루지 않는다.

### 6.3 UI는 실제 서비스 결과를 렌더링한다

React 컴포넌트는 파일 시스템, fetch, child process나 저장 형식을 알지 않는다. 서비스에서 반환된 typed result와 normalized error만 사용한다. 임시 UI 상태는 허용하지만 디스크 저장 성공, Provider 연결, 테스트 완료 같은 사실을 대신하면 안 된다.

### 6.4 테스트 mock은 경계 안에서만 사용한다

실제 API Key나 인터넷 연결은 자동 테스트에 넣지 않는다. 대신 local fake SSE server, 임시 userData와 임시 Workspace를 사용해 실제 production Adapter와 IPC 경계를 통과시킨다.

Mock 사용이 허용되는 조건은 다음과 같다.

- 테스트 파일 또는 명시적인 dependency injection에만 존재한다.
- production 기본값으로 선택되지 않는다.
- 사용자가 보는 성공을 미리 결정하지 않는다.
- 실제 parser, timeout, cancellation과 error normalization을 검증한다.

## 7. 변경 시작 체크리스트

```bash
git status --short
git branch --show-current
git log -8 --oneline --decorate
```

다음 문서를 순서대로 읽는다.

1. `AGENTS.md`
2. `docs/production-development-contract.md`
3. `prototype/AGENTS.md`
4. `README.md`
5. `design.md`
6. 수정 영역의 source와 관련 테스트

미커밋 파일은 소유자가 명확하지 않으면 수정하거나 stage하지 않는다. ZIP이나 외부 patch는 임시 디렉터리에 풀어 diff를 확인하고 필요한 파일만 반영한다.

## 8. 검증 기준

### 작은 변경

```bash
cd prototype
npm run typecheck
npx vitest run path/to/related.test.ts
npx playwright test path/to/related.spec.ts --workers=1 --retries=0
git diff --check
```

### 제품 단위 변경

```bash
cd prototype
npm run build:templates
npm run build:course
npm run typecheck
npm test
npm run test:sites
npm run build:desktop
npm run test:e2e -- --workers=1 --retries=0
```

### 릴리스 경계 변경

```bash
cd prototype
npm run package:dir
npm run package:mac
npm run inspect:package
npm run test:packaged
```

privileged 기능의 완료 증거는 실제 Electron 또는 packaged app에서 확보한다. 브라우저 DOM assertion, Unit Test 또는 service 직접 호출만으로 Renderer → Preload → Main 왕복을 검증했다고 표현하지 않는다.

## 9. 기능별 완료 조건

기능은 아래 질문에 모두 답할 수 있을 때 완료다.

- 데이터가 어디에서 왔는가?
- 앱을 재실행해도 필요한 상태가 복원되는가?
- 실제 실패를 성공처럼 숨기지 않는가?
- 사용자의 파일과 기존 데이터가 실패 후에도 보존되는가?
- Renderer가 권한·Secret을 직접 얻지 않는가?
- 입력 크기, 경로, revision, timeout과 취소를 검증하는가?
- 외부 파일 변경, 네트워크 실패와 프로세스 종료를 처리하는가?
- 실제 Electron 화면에서 버튼을 눌러 확인했는가?
- 관련 Unit·Integration·E2E와 production build가 통과했는가?
- 패키징 경로가 달라져도 필요한 resource를 찾는가?
- 구현한 범위와 검증하지 못한 범위를 문서에 정확히 기록했는가?

하나라도 답할 수 없다면 기능은 “완료”가 아니라 “부분 구현” 또는 “미검증”이다.

## 10. 새 AI 에이전트의 보고 형식

작업 완료 보고에는 다음을 포함한다.

1. 사용자가 겪은 증상과 근본 원인
2. 실제 데이터·파일·프로세스 흐름에서 수정한 경계
3. 주요 변경 파일
4. 실행한 검증 명령과 정확한 통과·실패 수
5. 실제 Electron 캡처 또는 패키지 검증 위치
6. 남은 미완료 기능, 외부 의존성과 기술 부채
7. 생성한 커밋 hash 또는 커밋하지 않은 이유

“동작합니다”, “상용화되었습니다”, “안전합니다” 같은 결론은 위 근거가 있을 때만 사용한다.

## 11. 현재 알려진 제품 경계

- 공개 macOS 배포에는 Developer ID 서명과 notarization이 아직 필요하다.
- 자동 업데이트 서버는 아직 없다.
- 앱 내부 Java 지원은 Monaco 기반이며 classpath-aware JDT Language Server는 아직 없다.
- 브라우저 fallback은 디자인·읽기 검토용이며 Electron 기능을 대체하지 않는다.
- course source와 manifest를 수정한 뒤에는 생성물을 직접 고치지 말고 `build:course`와 `build:templates`를 실행한다.

이 제한을 우회하는 가짜 구현을 추가하지 않는다. 필요한 범위를 실제로 구현하거나, 미완료 상태와 다음 작업을 정확히 남긴다.

## 관련 문서

- [저장소 에이전트 지침](../AGENTS.md)
- [실행·아키텍처·보안](../README.md)
- [Renderer 제품 결정](../prototype/AGENTS.md)
- [개발 계획과 검증 기록](development-plan.md)
- [개인정보 처리 기준](privacy.md)
- [릴리스 운영 가이드](release.md)
- [강의 자료 제작 방법](../prototype/docs/course-authoring.md)
