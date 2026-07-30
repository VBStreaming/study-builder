# Spring Boot REST API 실습 가이드

이 프로젝트는 화면만 흉내 내는 예제가 아니라 실제로 빌드하고 테스트할 수 있는 Spring Boot 프로젝트입니다.

## 1. 먼저 확인할 것

Study Builder의 **환경 점검**에서 Java와 `javac`가 모두 21 이상인지 확인합니다. Gradle은 프로젝트의 `gradlew`가 처음 실행될 때 공식 배포 파일을 내려받습니다.

```bash
./gradlew test
./gradlew bootRun
```

서버가 시작되면 `http://localhost:8080/api/posts`를 사용합니다.

## 2. 요청 흐름

`PostController`가 HTTP 요청을 받고 `PostService`에 기능 처리를 요청합니다. `PostService`는 규칙과 트랜잭션을 관리하고 `PostRepository`가 데이터베이스 접근을 담당합니다. `Post`는 테이블과 연결되는 Entity이며, `PostRequest`와 `PostResponse`는 API 입출력 형식을 분리합니다.

## 3. 학습 순서

1. `PostControllerTest`를 실행해 현재 기준 동작을 확인합니다.
2. Controller의 URL과 HTTP 메서드를 확인합니다.
3. Service에서 Entity와 DTO가 변환되는 위치를 확인합니다.
4. Validation 오류와 404 오류 응답을 확인합니다.
5. 코드를 수정한 뒤 다시 테스트합니다.

## 4. 실습 과제

- 게시글 제목 검색 API를 추가합니다.
- 생성일과 수정일을 Entity 및 응답에 추가합니다.
- 동일한 제목을 허용할지 규칙을 정하고 Service에서 검증합니다.
- Controller Test를 먼저 작성한 뒤 기능을 구현합니다.

## 5. 데이터 정책

H2 인메모리 데이터베이스를 사용하므로 애플리케이션을 종료하면 실습 데이터가 사라집니다. 사용자가 수정한 Java 코드와 문서는 선택한 Workspace에 그대로 남습니다.
