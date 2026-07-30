# SpringBoot를 이용한 백엔드 서비스 만들기

이 Workspace는 DUCAMI 강의의 Studymate 프로젝트를 실제로 실행하고 수정할 수 있는 완성형 Spring Boot 프로젝트입니다.

- 강의 원문: https://app.notion.com/p/SpringBoot-3aa6e559a65080b8ace0f98e381cd264
- 기준 코드: https://github.com/DUCAMI-10th/studymate-sample
- 반영 커밋: `119725eb152997e0f517d431fae844c21b864328`

## 실행

```bash
./gradlew test
./gradlew bootRun
```

기본 데이터베이스는 Workspace의 `data/`에 저장되는 H2입니다. 별도 MySQL을 사용하려면 `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DRIVER_CLASS_NAME`을 설정합니다.

서버 실행 후 Swagger UI는 `http://localhost:8080/swagger-ui/index.html`에서 확인합니다.

## Chapter 00. Spring Boot 시작과 프로젝트 생성

- Java 21, Gradle, HTTP, JSON, DB, JPA 기초를 확인합니다.
- `StudymateApplication`과 도메인 중심 패키지 구조를 읽습니다.
- `./gradlew test`로 프로젝트 기준 상태를 검증합니다.

## Chapter 01. Study 조회 API

- `StudyController → StudyService → StudyRepository → StudyEntity` 흐름을 따라갑니다.
- 목록과 상세 조회 응답 DTO가 Entity를 외부 계약에서 분리하는 이유를 확인합니다.

## Chapter 02. Study CRUD와 Validation

- Study 생성, 수정, 삭제를 실행합니다.
- `@RequestBody`, `@Valid`, 트랜잭션과 Dirty Checking을 확인합니다.
- `StudyControllerTest`로 정상·검증 실패·권한 실패를 함께 검증합니다.

## Chapter 03. Study와 Todo 관계

- `TodoEntity`의 `@ManyToOne`과 외래 키를 확인합니다.
- Study별 Todo 생성, 조회, 수정, 상태 변경, 삭제를 실행합니다.
- `TodoControllerTest`로 다른 Study와 사용자의 경계를 검증합니다.

## Chapter 04. 공통 응답과 예외 처리

- `ApiResponse<T>`, `ErrorResponse`, `ApplicationException`을 확인합니다.
- `GlobalExceptionHandler`가 도메인 예외와 Validation 오류를 HTTP 응답으로 바꾸는 흐름을 추적합니다.

## Chapter 05. 회원가입과 로그인

- `UserEntity`, 이메일 Unique 제약, `PasswordEncoder`, BCrypt를 확인합니다.
- 회원가입과 로그인 요청에서 평문 비밀번호가 저장되지 않는지 테스트합니다.

## Chapter 06. JWT와 Spring Security

- `JwtProvider`가 Access Token을 만들고 검증하는 흐름을 확인합니다.
- `JwtAuthenticationFilter → Authentication → SecurityContext` 흐름을 추적합니다.
- 로그인 응답의 토큰을 `Authorization: Bearer <token>`으로 전달해 보호된 API를 호출합니다.

## 실습 데이터 정책

- 프로젝트 파일과 H2 데이터는 선택한 Workspace 안에만 저장됩니다.
- Study Builder는 전체 Workspace를 AI Provider로 자동 전송하지 않습니다.
- `.env`, 개인 키, 인증서와 Credential 파일은 AI Context에 자동으로 포함되지 않습니다.
