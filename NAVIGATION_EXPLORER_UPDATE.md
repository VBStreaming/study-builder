# Study Builder browser tabs + Code OSS-style Explorer

## 반영 내용

### 위키·실습 탭

- 위키 목차와 실습 단계를 일반 클릭하면 현재 탭의 경로만 변경합니다.
- 페이지 또는 실습 단계마다 상단 탭이 계속 추가되지 않습니다.
- `Cmd+클릭` 또는 `Ctrl+클릭`일 때만 독립된 새 탭을 백그라운드에 만듭니다.
- 새로 만들어진 탭 안에서도 이후 일반 클릭은 해당 탭을 재사용합니다.
- 홈의 학습서, 위키 목차, 이전·다음 페이지, 실습 단계와 위키·학습 모드 전환이 모두 같은 규칙을 사용합니다.

### 실습 폴더 복원

- Practice 화면을 열 때마다 Electron에 저장된 최근 승인 폴더 복원을 시도합니다.
- 복원 가능한 폴더가 있으면 선택 창 없이 다시 연결합니다.
- 폴더가 삭제되거나 이동된 경우에만 폴더 선택 화면으로 돌아갑니다.

### Code OSS 스타일 파일 탐색기

- 실제 파일 경로를 기준으로 한 접기 가능한 계층형 트리
- Explorer 상단의 새 파일, 새 폴더, 새로 고침, 모두 접기, 폴더 변경
- 디렉터리 및 파일 행에 마우스를 올렸을 때 빠른 작업 표시
- 우클릭 메뉴: 새 파일, 새 폴더, 이름 변경, 상대 경로 복사, 휴지통 이동
- 트리 안에서 바로 파일·폴더 생성 및 이름 변경
- Java 파일 생성 시 자동 판별 또는 Controller·Service·Entity·Repository·Record·JUnit 유형 선택
- 생성 전에 package와 Java 유형 미리보기
- `F2` 이름 변경, `Delete` 휴지통 이동
- `ArrowLeft`/`ArrowRight` 디렉터리 접기·펼치기 및 부모·자식 이동
- 기존 Java/Spring 파일명 분석 및 package 자동 생성 기능 유지

전체 VS Code Workbench를 포함한 것이 아니라, Code OSS Explorer의 핵심 상호작용을 Study Builder의 기존 Electron 파일 권한 API 위에 구현합니다. 파일 생성·수정·삭제는 계속 Electron main process의 허용된 실습 폴더 내부에서만 수행됩니다.

## 적용

저장소 루트에서 실행합니다.

```bash
unzip -o study-builder-navigation-explorer-update.zip -d .
chmod +x apply-navigation-explorer-update.sh
./apply-navigation-explorer-update.sh
```

## 검증

```bash
cd prototype
npm run typecheck
npm test
npm run build:desktop
```

실제 UI 확인:

```bash
npm run dev:desktop
```
