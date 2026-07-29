# Study Builder 학습 모드 Handoff

## Figma

- File key: `HdxjSbLGMouLWHXKd5K50G`
- Primary prototype page: `09. Prototype`
- Primary start point: `Study Builder · 위키에서 학습 모드 전체 흐름`
- Responsive start point: `Study Builder · 1280 Focus Mode와 Agent 흐름`

## State model

- `workspaceMode`: `wiki | learning`
- `wikiDocumentMode`: `read | edit`
- `environmentState`: `empty | detected | preparing | ready | error`
- `runState`: `idle | awaitingApproval | running | failed | passed`
- `agentState`: `closed | summary | hint | diffReview | applied`
- `focusMode`: `balanced | code | guide`

위키/학습과 읽기/편집을 하나의 토글로 합치지 않는다. 모드를 전환해도 책, 장, 페이지, 읽던 위치, 실습 단계, 연결 폴더, 현재 파일, 최근 실행 결과를 유지한다.

## Layout

### 1440 × 900

- Header: 56px
- Learning navigation: 240px
- Learning guide: 380px
- Code workspace: 776px
- Agent rail: 44px
- Default editor content width: 592px
- Agent-open editor width: 656px
- Expanded terminal: 244px

### 1280 × 800

- Navigation rail: 64px
- Learning guide: 380px
- Code workspace: 792px
- Agent rail: 44px
- Editor content width: 608px

### 1024 × 768

- Navigation rail: 56px
- Learning guide: 360px
- File tree: hidden
- Editor content width: 564px
- Secondary header tools: compact group

## Approval boundaries

- A command runs only after `CommandApproval`.
- A file changes only after `LearningDiffView` approval.
- A generated learning note enters the book only after `SaveToWikiPreview` approval.
- Closing a panel preserves the file, selection, scroll position, and execution result.

## Prototype flow

1. Wiki Mode
2. Practice folder required
3. Project detected and Agent permissions reviewed
4. Environment preparing
5. Learning Mode default
6. Related file opened
7. Command approval
8. Command running
9. Test failed with Agent closed
10. Contextual Agent hint
11. Diff review
12. Retest running
13. Test passed
14. Save-to-Wiki preview
15. Wiki note saved

## Accessibility

- Use a 2px rust focus ring with a 2px offset.
- Keyboard order: header, learning navigation, guide, editor, bottom panel, Agent.
- Success and failure require icon, text, and surface treatment.
- Diff additions and deletions require labels and line prefixes, not color alone.
- Keep code at least 14px and terminal text at least 13px.
- Truncate long paths with middle ellipsis and expose the full value in a tooltip.

## Validation evidence

- `audit/learning-mode/desktop-default.png`
- `audit/learning-mode/desktop-failure.png`
- `audit/learning-mode/responsive-1280-fixed.png`
- `audit/learning-mode/responsive-1024-fixed.png`
- `audit/learning-mode/handoff-qa.png`

No P0, P1, or P2 design issue remained after the final pass.
