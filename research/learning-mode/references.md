# Study Builder 학습 모드 레퍼런스 리서치

조사일: 2026-07-29

## 서비스 레퍼런스

| Category | Reference | 빌릴 요소 | 사용하지 않을 요소 | 적용 화면 |
|---|---|---|---|---|
| Learning Flow | [CodeCrafters · How Challenges Work](https://app.codecrafters.io/concepts/overview) | 큰 프로젝트를 작은 stage로 나누고, 로컬 저장소의 실제 코드와 테스트 통과 조건을 연결하는 방식 | 경쟁·게임처럼 보이는 과도한 진행 표현 | PracticeStepList, 테스트 실행 흐름 |
| Learning Flow | [Hyperskill · Getting Started](https://support.hyperskill.org/hc/en-us/articles/8770808176404-Getting-started-with-Hyperskill) | 이론→연습→프로젝트 stage로 이어지는 학습 구조, 브라우저와 IDE의 역할 분리 | 강의 카탈로그와 코스 구매 중심 구조 | LearningGuidePanel, Wiki↔Learning 전환 |
| Learning Flow | [Exercism · Learning Mode](https://exercism.org/docs/building/product/unlocking-exercises) | 단계별 연습과 멘토링을 현재 exercise에 귀속시키는 방식 | 잠금 해제와 수집형 진행 구조 | 단계별 힌트, 현재 단계 문맥 |
| Editor & Terminal | [GitHub Codespaces · Deep dive](https://docs.github.com/en/codespaces/about-codespaces/deep-dive) | 파일·에디터·터미널·포트가 하나의 작업공간 안에서 역할별 panel로 정리되는 방식 | IDE 전체 기능을 그대로 복제하는 복잡도 | ProjectFileTree, BottomPanel |
| Editor & Terminal | [VS Code for the Web](https://code.visualstudio.com/docs/remote/vscode-web) | 탐색기, 편집기 탭, 상태 표시, 필요에 따른 환경 전환 | Activity Bar 전체와 확장 마켓 구조 | CodeEditorFrame, WorkspaceEnvironmentStatus |
| AI Agent | [Cursor · Diffs & Review](https://docs.cursor.com/en/agent/review) | 파일별 diff, 추가·삭제 라인, Accept/Reject의 사용자 통제 | AI 대화가 화면 중심이 되는 구조 | LearningDiffView, ApplyChangeBar |
| AI Agent | [GitHub Copilot CLI · Agentic review](https://docs.github.com/en/copilot/how-tos/copilot-cli/use-copilot-cli/agentic-code-review) | 명령을 실행하기 전 사용자 승인, 범위를 좁힌 문맥 검토 | 자동 실행을 기본값으로 두는 방식 | CommandApproval |
| AI Agent | [Replit · Checkpoints and Rollbacks](https://docs.replit.com/references/version-control/checkpoints-and-rollbacks) | 변경 전후 checkpoint, 변경 범위 확인, 되돌리기 | 전체 제품을 AI builder로 보이게 하는 Agent 중심 구조 | RevertAction, RevisionIndicator |
| Document & Code | [MDN Playground](https://developer.mozilla.org/en-US/play) | 문서 예시에서 바로 실행 환경으로 이동하고 수정 결과를 확인하는 짧은 루프 | HTML/CSS/JS 전용 다중 에디터 고정 배치 | OpenRelatedFileAction, RunCommandAction |
| Document & Code | [Jupyter](https://jupyter.org/) | 설명, 코드, 출력이 하나의 학습 문서 안에서 순서와 문맥을 유지하는 방식 | 모든 학습서를 cell notebook으로 바꾸는 방식 | LearningEvidenceSummary, SaveToWikiPreview |
| Document & Code | [Observable Cells](https://observablehq.com/documentation/cells/) | 필요한 순간에만 새로운 실행·설명 단위를 추가하는 낮은 마찰 | 데이터 시각화 중심의 반응형 cell 모델 | 실습 노트와 실행 증거 블록 |

## Pinterest Visual References

Pinterest는 기능의 근거가 아니라 밀도, 패널 비율, 밝은 코드 작업공간, 보조 패널 배치만 참고한다.

| No. | 원본 링크 | 분류 | 참고한 요소 | 사용하지 않을 요소 | 적용 정도 |
|---|---|---|---|---|---|
| 01 | https://kr.pinterest.com/pin/2674081026466744/ | Layout | 학습 정보와 작업 영역의 2열 비율 | 모바일 카드형 강의 탐색 | 중 |
| 02 | https://kr.pinterest.com/pin/349029039902325485/ | Layout | 좌측 rail과 넓은 메인 캔버스 | 화면 전체 카드화 | 낮음 |
| 03 | https://kr.pinterest.com/pin/47358233577779278/ | Color | 밝은 중성 배경과 얇은 구분선 | 앱스토어형 일러스트 | 낮음 |
| 04 | https://kr.pinterest.com/pin/3940718419131633/ | Component | 작은 상태 컨트롤의 밀도 | 큰 대시보드 KPI | 낮음 |
| 05 | https://kr.pinterest.com/pin/9570217953257775/ | Layout | 문서와 에디터 split pane | 강한 dark theme | 중 |
| 06 | https://kr.pinterest.com/pin/4714774605809388/ | Layout | 하단 결과 panel의 접힘 구조 | 고정된 다중 패널 | 중 |
| 07 | https://kr.pinterest.com/pin/3729612268969887/ | Component | 파일 탭과 panel header의 얇은 높이 | 장식성 강한 tab | 낮음 |
| 08 | https://kr.pinterest.com/pin/66709638223443892/ | Component | CLI 결과의 정보 계층과 mono type | 터미널이 화면 중심인 구조 | 중 |
| 09 | https://kr.pinterest.com/pin/728105464805164099/ | Layout | 보조 AI sidebar를 메인 작업에 종속시키는 구조 | 상시 열린 범용 챗봇 | 중 |
| 10 | https://kr.pinterest.com/pin/121597258686001126/ | Layout | 문맥 요약과 실행 결과를 같은 panel에 묶는 방식 | pastel·gradient 중심 시각 | 높음 |
| 11 | https://kr.pinterest.com/pin/8585055536859308/ | Color | 에디터와 앱 surface 사이의 미세한 대비 | 검은 배경의 완전 분리 | 중 |
| 12 | https://kr.pinterest.com/pin/19210735906155052/ | Component | 단계별 Agent action과 상태 row | 채팅 bubble 반복 | 중 |

## 핵심 결정

- 기본 레이아웃은 **Focus 전환형 구조**로 정한다. 학습 가이드와 코드 에디터를 나란히 두되, 파일 트리·터미널·Agent는 현재 작업에 따라 열리고 닫힌다.
- 터미널은 기본 접힘이다. 실행이나 오류 확인 때만 높이 220–240px로 열린다.
- Agent는 우측 전역 채팅이 아니라 현재 오류·코드 선택·승인 요청에 귀속된 340px drawer다.
- 책 목차와 파일 트리를 동시에 같은 좌측 column에 펼치지 않는다. 학습 내비게이션은 `목차 / 실습 단계` 탭, 파일 트리는 코드 작업공간 내부에서만 열린다.
- 작업공간 전환 `위키 / 학습`은 책 제목 옆에 두고, 위키 문서 상태 `읽기 / 편집`은 기존 우측 도구 영역에 유지한다.
- 1280px 이하에서는 책 목차가 rail로 축소되고, Agent가 열리면 학습 가이드가 요약 rail로 전환된다.
- 오류는 큰 red alert가 아니라 `실패 상태 + 기대값/실제값 + 관련 학습 개념`을 함께 보여주는 학습 증거로 표현한다.

## 캡처 증거

- `research/learning-mode/codecrafters-stages.png`
- `research/learning-mode/hyperskill-flow.png`
- `research/learning-mode/codespaces-workspace.png`
- `research/learning-mode/cursor-diff-review.png`
- `research/learning-mode/replit-checkpoints.png`
- `research/learning-mode/mdn-playground.png`
- `research/learning-mode/jupyter-document-code.png`
- `research/learning-mode/observable-cells.png`
- `research/learning-mode/pinterest-ai-sidebar-delayed.png`
- `research/learning-mode/pinterest-online-IDE-learning-interface-delayed.png`
- `research/learning-mode/pinterest-split-pane-documentation-code-editor-delayed.png`
