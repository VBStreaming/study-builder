# StudyMate Spring Boot 학습 시작 안내

이 Workspace는 Chapter 00부터 Chapter 06까지 이어지는 REST API 실습의 시작점입니다. 처음부터 완성 코드를 복사하지 않고, 현재 Chapter에서 필요한 패키지와 파일을 직접 만듭니다.

## 프로젝트에서 먼저 확인할 파일

- `build.gradle`: Plugin, Java 버전과 의존성을 선언합니다.
- `settings.gradle`: 루트 프로젝트 이름을 선언합니다.
- `src/main/java/com/ducami/studymate/StudymateApplication.java`: 애플리케이션 시작점입니다.
- `src/main/resources/application.yaml`: 실행 환경의 기본 설정입니다.
- `src/test/java/com/ducami/studymate/StudymateApplicationTests.java`: Spring Context 시작 여부를 확인합니다.
- `src/test/java/com/ducami/studymate/practice/PracticeVerificationTests.java`: 각 Chapter의 계약을 확인하는 단계별 검증 테스트입니다.

## 실행 명령

```bash
./gradlew test --tests '*StudymateApplicationTests'
./gradlew bootRun
```

Windows PowerShell 또는 명령 프롬프트에서는 다음 명령을 사용합니다.

```powershell
.\gradlew.bat test --tests "*StudymateApplicationTests"
.\gradlew.bat bootRun
```

## 학습 원칙

API의 요청과 응답을 먼저 정한 뒤 Entity, Repository, DTO, Service, Controller를 필요한 순서로 작성합니다. 현재 Chapter의 테스트가 통과하기 전에는 다음 Chapter의 완성 코드를 먼저 복사하지 않습니다.

각 실습 명령은 현재 단계의 검증 클래스만 실행합니다. 시작 프로젝트에서 아직 만들지 않은
클래스를 참조하는 단계는 의도적으로 실패하므로, 실패 로그를 구현할 계약의 목록으로 사용합니다.

장문 설명은 Study Builder 위키의 `spring-chapter-00`부터 `spring-chapter-06` 문서에서 확인합니다.
