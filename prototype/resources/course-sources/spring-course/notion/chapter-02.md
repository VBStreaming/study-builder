<!-- notion-page-id: 3a26e559a65081929b36e14020bfd09d -->
<!-- source-title: 2️⃣ Chapter 02. 스터디 생성·수정·삭제 -->
Chapter 01에서는 DB에 저장된 스터디를 조회하는 기능을 만들었습니다. 하지만 조회만 가능한 서비스에서는 새로운 스터디를 만들거나, 잘못 작성한 내용을 수정할 수 없습니다.
이번 챕터에서는 기존 조회 코드 위에 생성, 수정, 삭제 기능을 하나씩 추가해봅시다. 이 과정에서 JSON으로 전달된 값이 어떻게 Java 객체가 되는지, 잘못된 요청을 어떻게 막는지, JPA가 변경된 Entity를 어떻게 DB에 반영하는지를 확인합니다.
클라이언트가 JSON 요청을 보내면 Spring MVC가 이를 Request DTO로 변환합니다. Validation으로 요청값을 검사한 뒤 Service가 Entity를 생성하거나 변경하고, JPA가 필요한 `INSERT`, `UPDATE`, `DELETE`를 실행합니다.
처음부터 CRUD 전체 코드를 복사하지 않습니다. 생성 API를 먼저 완성하고 실제로 데이터가 저장되는 것을 확인한 뒤 수정과 삭제를 이어서 작성합니다.
> 완성 결과는 [`chapter/02-study-crud`](https://github.com/DUCAMI-10th/studymate-sample/tree/chapter/02-study-crud) 브랜치에서 확인할 수 있습니다. 모든 기능을 직접 만든 뒤 비교해봅시다.
## 이번 챕터에서 만들 기능
<table header-row="true">
<tr>
<td>기능</td>
<td>HTTP 메서드</td>
<td>경로</td>
<td>정상 상태 코드</td>
</tr>
<tr>
<td>Study 생성</td>
<td>`POST`</td>
<td>`/api/v1/studies`</td>
<td>`201 Created`</td>
</tr>
<tr>
<td>Study 수정</td>
<td>`PUT`</td>
<td>`/api/v1/studies/{id}`</td>
<td>`204 No Content`</td>
</tr>
<tr>
<td>Study 삭제</td>
<td>`DELETE`</td>
<td>`/api/v1/studies/{id}`</td>
<td>`204 No Content`</td>
</tr>
</table>
Chapter 01의 `GET /api/v1/studies`, `GET /api/v1/studies/{id}` 조회 API도 그대로 유지됩니다.
## 조회 요청과 상태 변경 요청의 차이
조회는 DB 상태를 바꾸지 않습니다.
`GET` 요청은 일반적으로 `SELECT`를 실행한 뒤 조회 결과를 반환하며 DB 상태를 변경하지 않습니다.
생성·수정·삭제는 DB 상태를 바꿉니다.
<table header-row="true">
<tr>
<td>HTTP 메서드</td>
<td>일반적인 DB 작업</td>
</tr>
<tr>
<td>`POST`</td>
<td>새로운 데이터를 `INSERT`합니다.</td>
</tr>
<tr>
<td>`PUT`·`PATCH`</td>
<td>대상을 조회한 뒤 값을 `UPDATE`합니다.</td>
</tr>
<tr>
<td>`DELETE`</td>
<td>대상을 `DELETE`합니다.</td>
</tr>
</table>
이번 Chapter에는 요청 Body, Request DTO, JSON 역직렬화, Validation, 쓰기 트랜잭션과 JPA 변경 감지 개념이 새로 등장합니다.
## 이번 챕터의 학습 순서
1. 생성 API 계약을 작성합니다.
2. `CreateStudyRequest`를 작성합니다.
3. `StudyEntity`에 생성 경로를 추가합니다.
4. `StudyService.save()`를 작성합니다.
5. `StudyController.create()`를 작성합니다.
6. 생성 API를 실행합니다.
7. 잘못된 입력을 보내 현재 문제를 확인합니다.
8. Validation을 추가합니다.
9. `UpdateStudyRequest`와 `Entity.update()`를 작성합니다.
10. 수정 Service와 Controller를 작성합니다.
11. Dirty Checking을 확인합니다.
12. 삭제 기능을 추가합니다.
13. `PUT`과 `PATCH`의 의미를 비교합니다.
14. 전체 CRUD를 실행합니다.
한 번에 CRUD 전체를 복사하지 않습니다. 생성 기능이 정상 동작한 뒤 수정으로, 수정이 동작한 뒤 삭제로 넘어갑니다.
## 스터디 생성
## 생성 요청 계약부터 작성하기
요청:
```javascript
POST /api/v1/studies
Content-Type: application/json
```
```json
{
  "title": "Spring Boot 스터디",
  "content": "매주 월요일에 진행합니다."
}
```
요청 JSON은 `CreateStudyRequest`로 변환됩니다. Service가 이를 바탕으로 `StudyEntity`를 만들고 Repository에 저장하면 DB에 `INSERT`가 실행되며, Controller는 `201 Created`를 반환합니다.
## Spring MVC가 `@RequestBody`를 처리하는 과정
Controller 메서드는 다음 형태입니다.
```java
@PostMapping
public ResponseEntity<Void> create(
        @RequestBody CreateStudyRequest request
) {
}
```
`@RequestBody`가 붙은 요청은 다음 순서로 처리됩니다.
1. `DispatcherServlet`이 POST 요청을 받습니다.
2. 요청 매핑 정보로 `StudyController.create()`를 선택합니다.
3. 메서드 매개변수의 `@RequestBody`를 확인합니다.
4. `HttpMessageConverter`가 `Content-Type`을 확인합니다.
5. Jackson이 JSON을 `CreateStudyRequest`로 역직렬화합니다.
6. 완성된 객체가 Controller 매개변수로 전달됩니다.
7. Controller 메서드가 실행됩니다.
`@RequestBody`가 JSON을 직접 파싱하는 것은 아닙니다. Spring MVC가 애너테이션을 보고 적절한 `HttpMessageConverter`를 선택하고, 일반적인 Spring Boot JSON 구성에서는 Jackson이 실제 변환을 수행합니다.
JSON을 Java 객체로 바꾸는 과정을 **역직렬화**라고 합니다.
## CreateStudyRequest 작성
```java
package com.ducami.studymate.domain.study.dto.request;

import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@NoArgsConstructor
public class CreateStudyRequest {

    private String title;
    private String content;
}
```
### Request DTO의 책임
Request DTO는 클라이언트가 어떤 입력을 보내야 하는지 표현합니다.
<table header-row="true">
<tr>
<td>객체</td>
<td>책임</td>
</tr>
<tr>
<td>`CreateStudyRequest`</td>
<td>Study 생성 API가 받을 입력 계약을 표현합니다.</td>
</tr>
<tr>
<td>`StudyEntity`</td>
<td>DB에 저장되는 상태와 JPA 매핑을 표현합니다.</td>
</tr>
</table>
둘을 분리하면 API에 `tagNames` 배열이 추가될 때는 Request DTO를 변경하고, DB에서 이를 별도 Tag 테이블로 저장할 때는 Entity 관계를 변경하는 식으로 두 구조를 독립적으로 다루기 쉬워집니다.
### 기본 생성자에 대해 정확히 이해하기
현재 샘플은 class 기반 DTO에 기본 생성자를 제공합니다.
```java
@NoArgsConstructor
```
Jackson은 설정과 DTO 형태에 따라 기본 생성자, 명시적 생성자, record 등 여러 방식으로 객체를 만들 수 있습니다. 이번 단계에서는 객체 생성 경로가 눈에 보이도록 기본 생성자를 둡니다. Chapter 06에서는 Java `record` DTO와 비교합니다.
## StudyEntity에 생성 경로 추가
```java
public StudyEntity(CreateStudyRequest request) {
    this.title = request.getTitle();
    this.content = request.getContent();
}
```
Service에서는 다음처럼 새 객체를 만듭니다.
```java
StudyEntity entity = new StudyEntity(request);
```
이 시점의 Entity는 Java 메모리에만 존재하며 아직 DB에 저장되지 않았습니다.
`new StudyEntity(request)`를 호출한 직후에는 Java 메모리에 객체만 생성되어 `id`가 `null`입니다. `studyRepository.save(entity)`가 실행되면 DB에 `INSERT`되고 생성된 ID가 Entity에 반영됩니다.
현재 입문 샘플에서는 변환 흐름을 직접 보기 위해 Entity 생성자가 Request DTO를 받습니다. 이후 계층 결합을 줄이고 싶다면 다음처럼 필요한 값만 받을 수도 있습니다.
```java
new StudyEntity(
        request.getTitle(),
        request.getContent()
);
```
지금은 어느 방식이 절대적인 정답인지보다 **요청 데이터가 Entity 상태로 이동하는 경로**를 이해하는 것이 우선입니다.
## StudyService에 생성 메서드 추가
```java
@Transactional
public Long save(CreateStudyRequest request) {
    StudyEntity entity = new StudyEntity(request);
    StudyEntity savedEntity = studyRepository.save(entity);
    return savedEntity.getId();
}
```
### `save()`가 새 Entity에서 수행하는 일
새로운 Entity를 `save()`에 전달하면 JPA가 이를 영속성 컨텍스트에서 관리하고 DB에 `INSERT`합니다. DB가 생성한 ID는 저장된 Entity에 다시 반영됩니다.
`GenerationType.IDENTITY`에서는 INSERT가 실행되어야 DB가 ID를 생성할 수 있으므로 저장 후 ID를 확인할 수 있습니다.
### 영속성 컨텍스트
영속성 컨텍스트는 JPA가 Entity를 관리하는 논리적인 공간입니다. Entity 상태를 추적하고 변경된 값을 감지하며, SQL 실행 시점을 조정하고 같은 Entity의 동일성을 관리합니다.
세부 상태 전이와 1차 캐시는 뒤에서 더 깊게 학습합니다.
## Controller에 생성 Endpoint 연결
```java
@PostMapping
public ResponseEntity<Void> create(
        @RequestBody CreateStudyRequest request
) {
    studyService.save(request);
    return ResponseEntity
            .status(HttpStatus.CREATED)
            .build();
}
```
새 리소스가 만들어졌으므로 `201 Created`를 반환합니다.
`ResponseEntity<Void>`는 응답 Body가 없다는 뜻이고, `201 Created`는 새 리소스 생성에 성공했다는 뜻입니다.
Service는 ID를 반환하지만 현재 Controller는 사용하지 않습니다. 이는 이후 공통 응답 Chapter에서 생성 ID를 응답 데이터에 넣기 위한 리팩터링 소재입니다.
## 생성 API 먼저 실행하기
다음 순서로 확인합니다.
1. 서버 실행
2. 생성 요청 전송
3. Controller의 request 값 확인
4. Service에서 Entity 생성 직후 `id == null` 확인
5. `save()` 이후 ID 확인
6. DB에서 INSERT 결과 확인
7. 목록 조회로 새 Study 확인
```javascript
POST /api/v1/studies
Content-Type: application/json
```
```json
{
  "title": "Spring Boot 스터디",
  "content": "매주 월요일에 진행합니다."
}
```
## 잘못된 요청 막기
## 검증 없이 생기는 문제
다음 요청을 보내 봅니다.
```json
{
  "title": "   ",
  "content": "제목이 공백입니다."
}
```
현재 코드는 요청 형식이 JSON이라는 사실만 확인할 뿐, 제목이 의미 있는 값인지 검사하지 않습니다. DB의 `nullable = false`는 `null`을 제한하지만 빈 문자열이나 공백 문자열까지 막지 못합니다.
<table header-row="true">
<tr>
<td>검증 위치</td>
<td>역할</td>
</tr>
<tr>
<td>DB 제약</td>
<td>저장 구조의 최소 무결성을 보장합니다.</td>
</tr>
<tr>
<td>API Validation</td>
<td>사용자가 보낸 값이 API 규칙에 맞는지 검사합니다.</td>
</tr>
</table>
두 검증은 목적이 다르며 함께 사용합니다.
## Bean Validation 규칙 추가
```java
@Getter
@NoArgsConstructor
public class CreateStudyRequest {

    @NotBlank(message = "제목은 필수입니다.")
    private String title;

    private String content;
}
```
`@NotBlank`는 다음 값을 허용하지 않습니다.
- `null`
- `""`
- `"   "`
DTO에 제약 애너테이션만 붙여서는 Controller 요청 검증이 자동으로 시작되지 않습니다. Controller 매개변수에 `@Valid`를 추가합니다.
```java
public ResponseEntity<Void> create(
        @RequestBody @Valid CreateStudyRequest request
) {
}
```
## Validation 실행 흐름
Validation은 JSON 역직렬화로 `CreateStudyRequest`가 만들어진 뒤 실행됩니다. 검증에 성공하면 Controller 메서드가 호출되고, 실패하면 `MethodArgumentNotValidException`이 발생해 Service까지 도달하지 않습니다.
검증 실패는 Controller 메서드 본문 실행 전에 발생하므로 Service는 호출되지 않습니다.
현재는 전역 예외 처리기가 없으므로 Spring의 기본 오류 응답을 확인합니다. Chapter 04에서 이 예외를 일관된 `ErrorResponse`로 바꿉니다.
### 직접 확인
Service `save()`에 중단점을 걸고 빈 제목 요청을 보냅니다.
- **예상 결과**
	- Service 중단점에 도달하지 않음
	- `400 Bad Request`
## 스터디 수정
## UpdateStudyRequest 작성
```java
@Getter
@NoArgsConstructor
public class UpdateStudyRequest {

    private String title;
    private String content;
}
```
현재 샘플은 `null`인 필드는 변경하지 않는 부분 수정 방식입니다.
```json
{
  "title": "Spring 심화 스터디"
}
```
`content`가 빠져 있으면 기존 값을 유지합니다.
## Entity가 자신의 상태를 변경하게 하기
```java
public void update(UpdateStudyRequest request) {
    if (request.getTitle() != null) {
        this.title = request.getTitle();
    }

    if (request.getContent() != null) {
        this.content = request.getContent();
    }
}
```
Service에서 필드마다 Setter를 호출하지 않고 Entity가 변경 동작을 제공합니다.
```plain text
study.setTitle(...)
study.setContent(...)
→ 단순 필드 조작

study.update(request)
→ Study 수정이라는 의도가 드러남
```
나중에 제목 길이, 상태별 수정 제한 같은 규칙이 생기면 Entity 메서드 안에서 일관되게 적용할 수 있습니다.
## Service 수정 메서드
```java
@Transactional
public void update(
        Long id,
        UpdateStudyRequest request
) {
    Optional<StudyEntity> studyOptional =
            studyRepository.findById(id);

    if (studyOptional.isEmpty()) {
        throw new IllegalArgumentException(
                "스터디가 존재하지 않습니다."
        );
    }

    StudyEntity study = studyOptional.get();
    study.update(request);
}
```
여기에는 `studyRepository.save(study)`가 없습니다. 그런데 트랜잭션이 끝나면 UPDATE가 실행될 수 있습니다.
## JPA 변경 감지, Dirty Checking
트랜잭션 안에서 조회한 Entity는 영속성 컨텍스트가 관리합니다. Entity 필드가 변경되면 JPA는 트랜잭션이 끝나는 시점에 초기 상태와 현재 상태를 비교합니다.
1. findById()로 Study 조회
2. 영속성 컨텍스트가 Study 상태 관리
3. study.update()로 필드 변경
4. 트랜잭션 종료 직전 flush
5. 이전 상태와 현재 상태 비교
6. 변경된 컬럼에 대한 UPDATE 실행
7. commit
이 동작을 변경 감지 또는 Dirty Checking이라고 합니다.
1. 관리 중인 Entity
2. 트랜잭션 안에서 상태 변경
3. 별도 save() 없이 UPDATE 가능
모든 Java 객체 변경이 자동 저장되는 것은 아닙니다. JPA가 관리하는 영속 Entity여야 하고, 변경을 DB에 반영할 트랜잭션 경계가 필요합니다.
## `@Transactional`의 동작 원리 입문
Spring은 일반적으로 `@Transactional`이 붙은 Bean 메서드 호출 앞뒤에 트랜잭션 처리를 추가하는 프록시를 사용합니다.
1. Controller가 StudyService Proxy 호출
2. 트랜잭션 시작
3. 실제 update() 실행
4. 정상 종료: flush와 commit
5. 예외 발생: rollback
메서드 코드에는 트랜잭션 시작·커밋 코드가 보이지 않지만 Spring이 공통 처리로 감쌉니다.
입문 단계에서는 다음 제한도 알아둡니다.
1. 같은 클래스 내부에서 this.update()처럼 직접 호출
2. 프록시를 거치지 않을 수 있음
3. 기대한 트랜잭션 적용이 되지 않을 수 있음
프록시 세부 구현은 나중에 학습하지만, 애너테이션이 단순 주석이 아니라 Spring이 메서드 호출을 감싸는 설정이라는 점은 이해해야 합니다.
## Controller 수정 Endpoint
```java
@PutMapping("/{id}")
public ResponseEntity<Void> update(
        @PathVariable Long id,
        @RequestBody UpdateStudyRequest request
) {
    studyService.update(id, request);
    return ResponseEntity.noContent().build();
}
```
수정 후 반환할 Body가 없으므로 `204 No Content`를 사용합니다.
## PUT과 PATCH를 비교하기
HTTP 의미상 보통 다음처럼 구분합니다.
- **PUT**
	- 대상 리소스의 전체 표현을 전달해 교체
- **PATCH**
	- 일부 변경 사항만 전달
현재 Entity 코드는 `null`이 아닌 값만 변경하므로 동작은 부분 수정에 가깝습니다.
```java
if (request.getTitle() != null) { ... }
```
따라서 두 방향 중 하나를 선택할 수 있습니다.
### PUT을 유지하는 경우
`title`, `content`를 모두 필수로 받고 전체 상태를 교체합니다.
### 부분 수정을 유지하는 경우
Controller를 `@PatchMapping`으로 변경합니다.
샘플 브랜치는 기존 `PUT` 구조를 유지하지만, 학습자는 이 차이를 인지하고 API 계약과 실제 동작을 일치시키는 리팩터링을 수행할 수 있어야 합니다.
## 스터디 삭제
## Service 삭제 메서드
```java
@Transactional
public void delete(Long id) {
    studyRepository.deleteById(id);
}
```
Controller:
```java
@DeleteMapping("/{id}")
public ResponseEntity<Void> delete(
        @PathVariable Long id
) {
    studyService.delete(id);
    return ResponseEntity.noContent().build();
}
```
삭제는 성공했지만 반환할 데이터가 없으므로 `204 No Content`를 반환합니다.
## 삭제 대상 존재 여부 문제
현재 코드는 삭제 전에 Study 존재 여부를 명시적으로 확인하지 않습니다.
- **`deleteById(id)`**
	- 해당 ID가 없을 때 어떤 응답을 줘야 하는가?
API 정책상 존재하지 않는 리소스 삭제를 성공으로 볼 수도 있고 `404`로 볼 수도 있습니다. Study 상세·수정과 같은 정책으로 `404`를 주고 싶다면 먼저 조회한 뒤 삭제합니다.
```java
StudyEntity study = findStudyOrThrow(id);
studyRepository.delete(study);
```
도메인 예외와 공통 404 응답은 Chapter 04에서 정리합니다.
## 전체 쓰기 흐름 정리
### 생성
1. POST JSON
2. @RequestBody 역직렬화
3. @Valid 검사
4. `StudyService.save()`
5. 새 StudyEntity
6. `JpaRepository.save()`
7. INSERT
8. `201 Created`
### 수정
1. `PUT/PATCH JSON`
2. `UpdateStudyRequest`
3. Study 조회
4. `Entity.update()`
5. Dirty Checking
6. UPDATE
7. `204 No Content`
### 삭제
1. `DELETE /studies/{id}`
2. `Service`
3. Repository 삭제
4. DELETE
5. `204 No Content`
## 직접 확인하기
### `@RequestBody` 제거
JSON 요청을 보내고 DTO 값과 요청 처리 결과를 확인합니다.
- `@RequestBody`를 제거하면 Spring MVC가 Body를 DTO로 변환하라는 정보를 잃습니다.
### `@Valid` 제거
공백 제목 요청이 Service와 DB까지 도달하는지 확인합니다.
### `@Transactional` 제거
수정 메서드에서 `save()` 없이 Entity만 변경한 뒤 UPDATE 실행 여부를 확인합니다.
- **예상 가능한 결과**
	- Repository 조회 트랜잭션이 끝난 뒤 Entity가 관리 범위를 벗어남
	- Service 메서드 종료 시 변경 감지가 일어나지 않음
환경과 호출 구조에 따라 로그를 직접 확인하며 왜 Service 레벨 작업 경계가 필요한지 분석합니다.
### 예외와 Rollback
트랜잭션 메서드 안에서 Entity를 변경한 뒤 RuntimeException을 발생시키고 DB 반영 여부를 확인합니다.
- **정상 종료**
	- commit
- **예외 발생**
	- rollback
### PUT 부분 요청
`title`만 보낸 뒤 결과를 확인하고 현재 API가 전체 수정인지 부분 수정인지 설명합니다.
## 학습 확인
- JSON이 Request DTO가 되는 Spring MVC 흐름을 설명할 수 있습니다.
- DTO Validation이 Controller 메서드 호출 전에 일어나는 이유를 설명할 수 있습니다.
- 새 Entity 저장과 ID 생성 흐름을 설명할 수 있습니다.
- 영속성 컨텍스트와 변경 감지를 입문 수준에서 설명할 수 있습니다.
- `@Transactional`이 작업 경계를 만든다는 사실을 설명할 수 있습니다.
- PUT과 PATCH의 의미를 현재 코드와 비교할 수 있습니다.
- 201과 204 상태 코드를 선택한 이유를 설명할 수 있습니다.
## 다음 챕터
Chapter 03에서는 Study 하나에 Todo 여러 개를 연결합니다. 단일 테이블 CRUD에서 벗어나 Primary Key와 Foreign Key, 1:N 관계, `@ManyToOne`, `@OneToMany`, 연관관계의 주인과 Query Method를 학습합니다.
## 공식 참고 문서
- [Spring MVC Request Body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)
- [Spring MVC Validation](https://docs.spring.io/spring-framework/reference/core/validation/beanvalidation.html)
- [Spring Transaction Annotation](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html)
- [Spring Data JPA Transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)
- [Jakarta Persistence Entity Operations](https://jakarta.ee/specifications/persistence/4.0/jakarta-persistence-spec-4.0)
