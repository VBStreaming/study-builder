# Study Builder 홈 화면 레퍼런스 조사

조사일: 2026-07-29

## 목표

홈은 학습 진도 대시보드나 코스 카탈로그가 아니라 사용자의 개인 학습서 서가다. 사용자가 앱을 열었을 때 가장 먼저 해야 할 일은 마지막 책과 같은 문맥으로 돌아가거나, 보유한 학습서를 찾는 것이다.

## Reference Matrix

| Reference | 확인한 기능 | 참고할 시각·구조 | 사용하지 않을 요소 | 적용 화면 |
|---|---|---|---|---|
| [Notion · Manage your Library](https://www.notion.com/help/manage-your-library) | Recents, Favorites, Shared, Private, 검색과 필터 | 하나의 Library 안에서 최근 항목과 전체 항목을 빠르게 전환하는 정보 구조 | 범용 페이지 관리, 팀스페이스·Agent 항목 | 홈 사이드바, 내 학습서 |
| [Figma · Guide to the file browser](https://help.figma.com/hc/en-us/articles/14381406380183-Guide-to-the-file-browser) | Recents, search, project location, context menu | 최근 항목을 즉시 다시 여는 중심 캔버스, 왼쪽 탐색과 조용한 파일 목록 | 커뮤니티·플러그인 마켓, 팀 관리 | 최근 책, 책 컨텍스트 메뉴 |
| [GitBook · GitBook UI](https://gitbook.com/docs/resources) | Home, Spaces, Quick find, 최근 편집·discussion | 제품 전체 문서와 현재 space를 다른 계층으로 분리하는 방식 | 팀 작업·변경 요청 중심 홈 | 제품 홈과 책 내부 위키의 분리 |
| [GitBook · Collections](https://gitbook.com/docs/content-editor/editor/content-structure/what-is-a-collection) | collection → sub-collection → space | 책을 주제별로 묶을 수 있는 확장 가능한 구조 | 권한 관리 중심 표현 | 향후 학습서 모음 |
| [Readwise Reader · Library configuration](https://docs.readwise.io/reader/guides/workflows/library-configuration) | Library, Later, Archive, active shortlist | 모든 자료를 한 번에 보여 주지 않고 현재 읽을 항목을 좁히는 구조 | inbox-zero 생산성 프레이밍 | 계속 학습하기, 보관함 |
| [Readwise Reader · Default views](https://docs.readwise.io/reader/guides/filtering/default-views) | Continue reading, Recently highlighted, Quick reads | 최근 읽기 위치를 별도 탐색 없이 복원하는 개념 | 읽기 시간 배지와 과도한 필터 | 계속 학습하기 |
| [Readwise Reader · Search](https://docs.readwise.io/reader/docs/faqs/searching) | Library 전체 본문 검색 | 제목뿐 아니라 책 안의 문장·질문까지 검색하는 방향 | 온라인/오프라인 검색 설정 노출 | 전역 검색 |

## Pinterest Visual Moodboard

기능 근거가 아니라 레이아웃, 정보 밀도, 패널 비율만 참고한다. 기존 학습 모드 조사에서 수집한 12개 레퍼런스 가운데 문서+에디터 분할, 밝은 중성 표면, AI 보조 패널, 파일 탭 밀도를 재사용한다.

- https://kr.pinterest.com/pin/2674081026466744/ — 좁은 왼쪽 rail과 넓은 작업 캔버스 비율
- https://kr.pinterest.com/pin/349029039902325485/ — 문서 라이브러리형 사이드바 밀도
- https://kr.pinterest.com/pin/47358233577779278/ — 밝은 중성 배경과 얇은 구분선
- https://kr.pinterest.com/pin/9570217953257775/ — 문서와 작업공간 split pane
- https://kr.pinterest.com/pin/728105464805164099/ — 보조 Agent 패널의 종속적 배치
- https://kr.pinterest.com/pin/8585055536859308/ — 에디터와 앱 표면 사이의 미세한 대비

Pinterest의 대형 KPI 카드, 둥근 대시보드 카드, 진한 dark IDE, pastel gradient, 상시 열린 AI 채팅은 사용하지 않는다.

## Key Decisions

1. 홈의 최상위 행동은 “새 학습서 만들기”가 아니라 “마지막 문맥으로 돌아가기”다.
2. `계속 학습하기`는 큰 마케팅 hero 카드가 아니라 책·페이지·실습 단계를 한 행에서 읽는 문서형 영역이다.
3. 책 목록은 카드보다 서가/파일 브라우저에 가깝게 구성한다. 책 표식은 작고 내용 정보가 중심이다.
4. 최근 활동은 통계가 아니라 원래 학습서 위치로 돌아가는 링크다.
5. 홈의 전역 검색은 책 제목, 본문, 질문, 노트를 함께 찾는 입구다.
6. 위키와 학습 모드는 책 안의 작업 방식이므로 홈 전역 내비게이션에 별도 최상위 메뉴로 두지 않는다.

## Selected visual target

- 홈 시안: `/Users/wars/.codex/generated_images/019fac18-fbca-7a40-aed2-10185f220efd/call_VeH4i3ayFrPhuB32MwDhmOhZ.png`
- 학습 모드 시안: `audit/learning-mode/desktop-default.png`

두 시안 모두 기존 Wiki 프로토타입의 따뜻한 종이 표면, 얇은 gray-green 선, 러스트 강조색, 56px 상단 바, 작은 반경을 유지한다.
