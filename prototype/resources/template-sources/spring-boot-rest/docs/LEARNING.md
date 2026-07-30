# SpringBoot를 이용한 백엔드 서비스 만들기

이 Workspace는 완성 예제가 아니라 직접 구현하는 시작 프로젝트입니다. 위키에서 개념과 전체 예제를 읽고, 학습 모드의 목차 순서대로 파일을 만든 뒤 테스트로 확인합니다.

- 강의 원문: https://app.notion.com/p/SpringBoot-3aa6e559a65080b8ace0f98e381cd264
- 참고 완성본: https://github.com/DUCAMI-10th/studymate-sample

## Chapter 00. Spring Boot 시작과 프로젝트 생성

1. Java 21과 Gradle Wrapper를 확인합니다.
2. `StudymateApplication`을 실행합니다.
3. `./gradlew test`로 시작 상태를 확인합니다.

## Chapter 01. Study 조회 API

1. Study Entity와 Repository를 만듭니다.
2. 응답 DTO, Service, Controller를 순서대로 만듭니다.
3. 목록·상세 조회 요청과 없는 ID를 확인합니다.

## Chapter 02. Study CRUD와 Validation

1. 생성·수정 요청 DTO와 Validation 규칙을 만듭니다.
2. Service의 트랜잭션과 Dirty Checking을 확인합니다.
3. 정상·검증 실패 테스트를 작성합니다.

## Chapter 03. Study와 Todo 관계

1. Todo Entity와 Study 외래 키를 만듭니다.
2. Study 범위 안에서 Todo CRUD를 구현합니다.
3. 다른 Study의 Todo 접근을 차단하는 테스트를 작성합니다.

## Chapter 04. 공통 응답과 예외 처리

1. `ApiResponse<T>`와 상태 코드를 정의합니다.
2. 도메인 예외를 만듭니다.
3. 전역 예외 처리에서 일관된 HTTP 응답으로 변환합니다.

## Chapter 05. 회원가입과 로그인

1. User Entity와 이메일 Unique 제약을 만듭니다.
2. BCrypt로 비밀번호를 해시합니다.
3. 회원가입·로그인 성공과 실패를 테스트합니다.

## Chapter 06. JWT와 Spring Security

1. JWT 발급·검증을 구현합니다.
2. 인증 필터와 Security Filter Chain을 연결합니다.
3. 누락·변조·만료 토큰과 보호된 API를 테스트합니다.

## 완료 기준

챕터를 클릭하거나 파일을 여는 것만으로 완료되지 않습니다. 직접 구현한 뒤 학습 모드에서 `./gradlew test`가 성공해야 해당 단계가 완료됩니다.
