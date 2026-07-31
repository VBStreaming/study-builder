# Chapter 02. Study 생성·수정·삭제

Chapter 01에서는 DB에 저장된 Study를 조회했습니다. 이번 Chapter에서는 새로운 Study를 만들고, 기존 값을 수정하거나 삭제합니다. JSON 요청이 Java 객체로 바뀌는 과정, 입력값 검증과 JPA 변경 감지를 순서대로 확인합니다.

## 학습 목표

- `POST /api/v1/studies`로 Study를 생성합니다.
- `PUT /api/v1/studies/{id}`로 Study를 수정합니다.
- `DELETE /api/v1/studies/{id}`로 Study를 삭제합니다.
- `@RequestBody`, `@Valid`, 쓰기 트랜잭션과 Dirty Checking을 설명합니다.

## 02-1. 이번 Chapter의 API

| 기능 | 메서드 | 경로 | 정상 상태 |
| --- | --- | --- | --- |
| Study 생성 | `POST` | `/api/v1/studies` | `201 Created` |
| Study 수정 | `PUT` | `/api/v1/studies/{id}` | `204 No Content` |
| Study 삭제 | `DELETE` | `/api/v1/studies/{id}` | `204 No Content` |

조회는 주로 `SELECT`를 실행하고 DB 상태를 바꾸지 않습니다. 생성·수정·삭제는 각각 `INSERT`, `UPDATE`, `DELETE`와 연결되며 쓰기 트랜잭션이 필요합니다.

## 02-2. 생성 요청 계약부터 정하기

요청은 다음 형태로 보냅니다.

```http
POST /api/v1/studies
Content-Type: application/json
```

```json
{
  "title": "Spring Boot 스터디",
  "content": "매주 월요일에 진행합니다."
}
```

Spring MVC는 JSON을 Request DTO로 바꿉니다. 이 변환을 역직렬화라고 합니다.

```text
DispatcherServlet
→ 요청 매핑으로 StudyController.create() 선택
→ @RequestBody 확인
→ HttpMessageConverter 선택
→ Jackson이 JSON을 CreateStudyRequest로 변환
→ Validation 실행
→ Controller 메서드 호출
```

`@RequestBody`가 직접 JSON을 읽는 것은 아닙니다. Spring MVC가 변환기를 선택하고 일반적인 Spring Boot JSON 구성에서는 Jackson이 실제 변환을 수행합니다.

## 02-3. CreateStudyRequest 작성

```text
src/main/java/com/ducami/studymate/domain/study/dto/request/CreateStudyRequest.java
```

```java
package com.ducami.studymate.domain.study.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateStudyRequest(
        @NotBlank(message = "제목은 필수입니다.")
        @Size(max = 100, message = "제목은 100자 이하여야 합니다.")
        String title,

        @Size(max = 2000, message = "내용은 2000자 이하여야 합니다.")
        String content
) {
}
```

Request DTO는 API가 받을 입력 계약을 표현합니다. Entity는 DB에 저장할 상태와 JPA 매핑을 표현합니다. 두 구조는 역할이 다르기 때문에 분리합니다.

`@NotBlank`는 `null`, 빈 문자열과 공백만 있는 문자열을 허용하지 않습니다. DB의 `nullable = false`는 `null`을 제한하지만 공백 문자열까지 막지 못합니다.

| 검증 위치 | 책임 |
| --- | --- |
| Request Validation | 사용자가 보낸 값이 API 규칙에 맞는지 검사 |
| DB 제약 | 최종 저장 구조의 무결성 보호 |

두 검증은 대체 관계가 아닙니다.

## 02-4. StudyEntity에 생성 경로 추가

Entity가 어떤 값으로 만들어질 수 있는지 명확하게 표현합니다.

```java
private StudyEntity(String title, String content) {
    this.title = title;
    this.content = content;
}

public static StudyEntity create(
        String title,
        String content
) {
    return new StudyEntity(title, content);
}
```

Service에서는 다음처럼 사용합니다.

```java
StudyEntity study = StudyEntity.create(
        request.title(),
        request.content()
);
```

이 시점에는 Java 메모리에 객체만 존재하고 `id`는 `null`입니다. Repository에 저장한 뒤 DB가 생성한 ID가 Entity에 반영됩니다.

Request DTO 전체를 Entity 생성자에 전달할 수도 있지만, 필요한 값만 넘기면 Entity가 웹 계층의 DTO 타입에 직접 의존하지 않습니다.

## 02-5. 생성 Service 작성

Chapter 01의 `StudyService`에 쓰기 메서드를 추가합니다.

```java
@Transactional
public Long create(CreateStudyRequest request) {
    StudyEntity study = StudyEntity.create(
            request.title(),
            request.content()
    );

    StudyEntity saved = studyRepository.save(study);
    return saved.getId();
}
```

클래스에 `@Transactional(readOnly = true)`가 있어도 메서드의 `@Transactional`이 더 구체적인 설정으로 적용됩니다.

새 Entity를 `save()`에 전달하면 JPA가 영속성 컨텍스트에서 관리하고 DB에 `INSERT`합니다. `GenerationType.IDENTITY`에서는 ID를 얻기 위해 저장 시점에 INSERT가 실행될 수 있습니다.

## 02-6. 생성 Controller 연결

```java
@PostMapping
public ResponseEntity<Void> create(
        @Valid @RequestBody CreateStudyRequest request
) {
    studyService.create(request);

    return ResponseEntity
            .status(HttpStatus.CREATED)
            .build();
}
```

새 리소스를 만들었으므로 `201 Created`를 반환합니다. 현재는 Body를 비워 두지만, Chapter 04에서 공통 응답을 도입하며 생성 ID를 응답 데이터에 넣습니다.

DTO에 제약 애너테이션만 붙여서는 Controller 입력 검증이 시작되지 않습니다. 매개변수에 `@Valid`가 있어야 합니다.

## 02-7. 생성 기능 먼저 확인하기

수정과 삭제를 한꺼번에 작성하지 말고 생성부터 확인합니다.

1. 서버를 실행합니다.
2. 정상 JSON을 보냅니다.
3. `save()` 전 Entity ID가 `null`인지 확인합니다.
4. 저장 후 ID가 생겼는지 확인합니다.
5. 목록 조회에서 새 Study가 보이는지 확인합니다.
6. 공백 제목을 보내 `400 Bad Request`가 되는지 확인합니다.

```bash
curl -i -X POST http://localhost:8080/api/v1/studies \
  -H 'Content-Type: application/json' \
  -d '{"title":"Spring Boot 스터디","content":"매주 월요일 진행"}'
```

잘못된 요청도 보냅니다.

```bash
curl -i -X POST http://localhost:8080/api/v1/studies \
  -H 'Content-Type: application/json' \
  -d '{"title":"   ","content":"제목이 공백입니다."}'
```

현재 Validation 오류의 JSON 형태는 Spring 기본 응답일 수 있습니다. Chapter 04에서 필드별 오류를 일정한 구조로 바꿉니다.

## 02-8. 수정 요청 DTO 작성

```text
src/main/java/com/ducami/studymate/domain/study/dto/request/UpdateStudyRequest.java
```

```java
package com.ducami.studymate.domain.study.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateStudyRequest(
        @NotBlank(message = "제목은 필수입니다.")
        @Size(max = 100, message = "제목은 100자 이하여야 합니다.")
        String title,

        @Size(max = 2000, message = "내용은 2000자 이하여야 합니다.")
        String content
) {
}
```

생성과 수정의 입력 규칙이 같아 보여도 API 계약은 분리할 수 있습니다. 이후 생성에만 필요한 값이나 수정에만 필요한 값이 생길 수 있기 때문입니다.

## 02-9. Entity의 상태 변경 메서드

Entity에 의도가 드러나는 변경 메서드를 추가합니다.

```java
public void update(String title, String content) {
    this.title = title;
    this.content = content;
}
```

모든 필드에 Setter를 열어 두기보다 `update()`처럼 허용한 동작을 통해 상태를 변경합니다. 객체가 상태 변경 규칙을 관리할 수 있고, 호출 코드에서도 어떤 작업인지 드러납니다.

## 02-10. 수정 Service와 Dirty Checking

```java
@Transactional
public void update(Long id, UpdateStudyRequest request) {
    StudyEntity study = studyRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException(
                    "스터디가 존재하지 않습니다."
            ));

    study.update(request.title(), request.content());
}
```

조회한 Entity는 트랜잭션 안에서 영속 상태입니다. 필드를 변경하면 JPA가 초기 상태와 현재 상태를 비교해 트랜잭션 종료 시점에 필요한 `UPDATE`를 실행합니다. 이를 변경 감지, Dirty Checking이라고 합니다.

따라서 수정 후 `studyRepository.save(study)`를 반드시 다시 호출할 필요는 없습니다. 중요한 조건은 Entity가 현재 영속성 컨텍스트에서 관리되고 있고, 변경이 쓰기 트랜잭션 안에서 일어나는 것입니다.

## 02-11. 수정 Controller

```java
@PutMapping("/{id}")
public ResponseEntity<Void> update(
        @PathVariable Long id,
        @Valid @RequestBody UpdateStudyRequest request
) {
    studyService.update(id, request);
    return ResponseEntity.noContent().build();
}
```

응답 Body가 필요하지 않으므로 `204 No Content`를 사용합니다.

## 02-12. 삭제 구현

Service는 삭제할 대상을 먼저 확인합니다.

```java
@Transactional
public void delete(Long id) {
    StudyEntity study = studyRepository.findById(id)
            .orElseThrow(() -> new IllegalArgumentException(
                    "스터디가 존재하지 않습니다."
            ));

    studyRepository.delete(study);
}
```

Controller를 연결합니다.

```java
@DeleteMapping("/{id}")
public ResponseEntity<Void> delete(
        @PathVariable Long id
) {
    studyService.delete(id);
    return ResponseEntity.noContent().build();
}
```

대상 존재 여부를 확인하지 않고 `deleteById(id)`만 호출할 수도 있지만, API에서 없는 리소스를 어떻게 처리할지 명확하게 정하려면 조회 후 도메인 오류를 발생시키는 방식이 이해하기 쉽습니다.

## 02-13. PUT과 PATCH 구분

`PUT`은 일반적으로 리소스 전체 표현을 교체하는 의미로 사용하고, `PATCH`는 일부 필드만 변경하는 의미로 사용합니다.

현재 수정 요청은 제목과 내용을 모두 받기 때문에 `PUT`을 사용합니다. 제목만 선택적으로 바꾸는 기능을 만들면 nullable 필드 처리와 변경 규칙을 별도로 설계하고 `PATCH`를 고려할 수 있습니다.

HTTP 메서드 이름만 보고 구현을 결정하지 말고 API가 어떤 입력을 받고 어떤 상태를 바꾸는지 계약으로 정합니다.

## 02-14. 전체 CRUD 확인

다음 순서로 요청합니다.

1. Study 생성
2. 생성된 ID로 상세 조회
3. 제목과 내용 수정
4. 상세 조회로 변경 확인
5. Study 삭제
6. 삭제한 ID 재조회

```bash
./gradlew test --tests '*StudyCrudControllerTest'
```

테스트에는 다음 조건을 포함합니다.

- 정상 생성은 `201 Created`
- 공백 제목은 `400 Bad Request`
- 수정은 `204 No Content`이고 다시 조회하면 값이 변경됨
- 삭제는 `204 No Content`
- 존재하지 않는 ID의 현재 오류 응답을 기록함

## 학습 확인

- JSON Body가 Controller 매개변수로 전달되는 과정을 설명할 수 있나요?
- `@NotBlank`와 DB의 `nullable = false`가 같은 검증이 아닌 이유를 설명할 수 있나요?
- 영속 Entity를 변경한 뒤 UPDATE가 실행되는 이유를 설명할 수 있나요?
- 생성·수정·삭제에 사용한 상태 코드가 각각 무엇을 의미하는지 설명할 수 있나요?

## 다음 Chapter

다음 Chapter에서는 Todo 테이블에 `study_id` Foreign Key를 추가하고, `@ManyToOne`으로 Study와 Todo를 연결해 중첩 리소스 API를 구현합니다.

## 공식 참고 문서

- [Spring MVC Request Body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)
- [Spring MVC Validation](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html)
- [Spring Data JPA Transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)
- [Jakarta Bean Validation](https://jakarta.ee/specifications/bean-validation/)
