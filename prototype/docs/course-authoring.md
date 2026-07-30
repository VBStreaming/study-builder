# Study Builder 강의 자료 제작 방법

강의 자료는 **실습 목차**, **시작 템플릿**, **위키 Markdown** 세 묶음으로 준비합니다. 세 묶음의 Chapter 번호와 파일 경로를 같게 유지하면 앱에서 자연스럽게 연결됩니다.

## 1. 실습 목차 만들기

파일: `src/practice/practiceData.js`

`practiceSteps`에 Chapter 순서대로 객체를 추가하거나 수정합니다.

```js
{
  id: 2,
  pageId: "spring-chapter-01",
  chapter: "Chapter 01",
  title: "Study 조회 API",
  heading: "Study 조회 흐름을 구현하세요",
  objective: "이 단계에서 사용자가 얻을 결과",
  concepts: ["먼저 이해할 개념 1", "개념 2", "개념 3"],
  task: ["직접 구현할 작업 1", "확인할 요청 2", "통과할 테스트 3"],
  check: ["사용자가 답해 볼 질문 1", "질문 2"],
  file: "src/main/java/com/example/study/StudyController.java",
}
```

- `id`는 1부터 빈 번호 없이 사용합니다.
- `pageId`는 연결할 위키 문서 ID와 같게 둡니다.
- `file`은 Workspace 기준 상대 경로만 사용합니다.
- 긴 설명은 위키에 쓰고, 실습 화면에는 사용자가 지금 할 행동과 완료 조건을 씁니다.
- 파일이 템플릿에 없으면 관련 파일 버튼이 부모 폴더와 빈 파일을 함께 생성합니다. 자리표시용 `.gitkeep`은 탐색기에 노출되므로 넣지 않습니다.

## 2. Spring Boot 시작 템플릿 만들기

폴더: `resources/template-sources/spring-boot-rest/`

이 폴더 전체가 사용자가 선택한 빈 Workspace에 복사됩니다. 완성 코드를 넣지 말고 해당 강의를 시작할 수 있는 Spring Initializr 수준의 파일만 둡니다.

필수 파일:

```text
.study-builder-template.json
build.gradle
settings.gradle
gradlew
gradlew.bat
gradle/wrapper/*
src/main/java/.../Application.java
src/main/resources/application.yaml
src/test/java/.../ApplicationTests.java
docs/LEARNING.md
```

`.study-builder-template.json`의 `entryFile`, `guideFile`, `testCommand`는 실제 파일과 일치해야 합니다. 내용을 바꾼 뒤 ZIP을 다시 만듭니다.

```bash
cd prototype
npm run build:templates
```

완성 예제가 필요하면 `resources/reference-sources/studymate-complete/`를 참고합니다. 이 참고 폴더는 사용자 Workspace에 복사되지 않습니다.

## 3. 위키 자료 만들기

가장 간단한 방법은 Chapter별 UTF-8 Markdown 파일을 만드는 것입니다.

````md
# Chapter 01. Study 조회 API

## 학습 목표

이 챕터를 마치면 할 수 있는 일을 씁니다.

## 핵심 개념

- Controller의 책임
- Service의 책임
- Repository의 책임

## 직접 구현하기

```java
// 실행 가능한 예제 코드
```

## 직접 확인하기

1. 호출할 API
2. 예상 응답
3. 실패 조건

## 학습 확인

- 스스로 답할 질문
- 통과해야 하는 테스트

## 다음 챕터

다음 단계에서 이어질 내용을 한 문장으로 씁니다.
````

앱의 위키 화면에서 **Markdown 가져오기**를 눌러 파일을 넣습니다. Markdown 가져오기는 새 문서를 만들므로 이미 저장된 사용자 데이터나 원본 파일을 덮어쓰지 않습니다.

새 설치의 기본 위키로 배포하려면 `electron/storage/seed-data.ts`에도 같은 내용을 block 형태로 반영합니다. 이미 앱을 사용 중인 사람에게는 seed 변경이 적용되지 않으므로 Markdown 가져오기를 사용합니다.

## 4. 확인 순서

```bash
cd prototype
npm run build:templates
npm run typecheck
npm run test
npm run test:e2e
npm run build:desktop
```

수동으로는 빈 폴더에 템플릿을 만든 뒤 다음을 확인합니다.

1. 첫 화면에는 Application과 Gradle 파일만 있고 완성 도메인 코드는 없어야 합니다.
2. Chapter를 클릭해도 완료 체크와 진행률이 바뀌지 않아야 합니다.
3. 관련 파일 만들기, 저장, 앱 재시작 후 Workspace 복원이 작동해야 합니다.
4. 해당 단계에서 테스트가 성공했을 때만 완료 체크와 진행률이 바뀌어야 합니다.
5. ‘전체 설명 보기’가 현재 Chapter의 위키 문서를 열어야 합니다.

## 5. 전달할 파일 묶음

직접 만든 자료를 앱에 넣어 달라고 전달할 때 아래 구조로 압축하면 됩니다.

```text
spring-course/
├─ practiceData.js
├─ template/
│  └─ Spring Initializr 프로젝트 전체
└─ wiki/
   ├─ chapter-00.md
   ├─ chapter-01.md
   └─ ...
```

API Key, `.env`, 실제 DB 파일, 개인 인증서, `build/`, `.gradle/`과 `data/`는 넣지 않습니다.
