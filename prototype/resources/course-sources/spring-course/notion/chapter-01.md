<!-- notion-page-id: f4b6e559a650828c8990810c3241cb1b -->
<!-- source-title: Chapter 01. 스터디 조회 API와 요청 흐름 -->
이번 챕터부터는 실제로 Spring Boot를 이용한 애플리케이션 개발을 시작합니다.
처음부터 생성·수정·삭제까지 모두 만들지는 않습니다. 먼저 DB에 저장된 스터디를 조회하면서 하나의 HTTP 요청이 Spring MVC, Service, Repository와 JPA를 거쳐 처리되는 흐름을 확인해봅시다.
## 이번 챕터에서 만들 기능
<table header-row="true">
<tr>
<td>기능</td>
<td>HTTP 메서드</td>
<td>경로</td>
<td>정상 상태 코드</td>
</tr>
<tr>
<td>Study 목록 조회</td>
<td>`GET`</td>
<td>`/api/v1/studies`</td>
<td>`200 OK`</td>
</tr>
<tr>
<td>Study 상세 조회</td>
<td>`GET`</td>
<td>`/api/v1/studies/{id}`</td>
<td>`200 OK`</td>
</tr>
</table>
## Spring MVC에서 요청이 처리되는 흐름
클라이언트가 Controller의 메서드를 직접 실행하는 것은 아닙니다. 내장 Tomcat이 HTTP 요청을 받은 뒤 Spring MVC의 중앙 진입점인 `DispatcherServlet`에 전달합니다. `DispatcherServlet`은 애플리케이션이 시작될 때 등록된 요청 정보를 바탕으로 HTTP 메서드와 경로에 맞는 Controller 메서드를 찾습니다.
예를 들어 `GET /api/v1/studies` 요청이 들어오면 `StudyController.findAll()`이 실행됩니다. Controller는 `StudyService.findAll()`을 호출하고, Service는 `StudyRepository.findAll()`을 이용해 DB에 저장된 데이터를 조회합니다. 실제 `SELECT`는 JPA 구현체인 Hibernate가 생성하고 실행합니다.
조회 결과는 `StudyEntity` 목록으로 돌아옵니다. Service가 이를 API 응답에 사용할 `StudySummaryResponse` 목록으로 변환하고, Spring MVC가 반환된 Java 객체를 JSON으로 직렬화해 `200 OK`와 함께 클라이언트에게 전달합니다.
## Study 데이터 구조 설계
무작정 Java 클래스부터 만들지 말고 사용자가 어떤 데이터를 필요로 하는지 먼저 생각해봅시다.
사용자는 자신이 원하는 스터디를 만들고, 스터디의 이름과 내용을 작성합니다. 실제 서비스라면 모집 인원, 진행 기간과 작성자 같은 값도 필요할 수 있지만 현재는 요청 흐름을 이해하는 데 필요한 값만 사용합니다.
<table header-row="true">
<tr>
<td>id</td>
<td>title</td>
<td>content</td>
</tr>
<tr>
<td>1</td>
<td>Spring Boot 스터디</td>
<td>매주 월요일 진행</td>
</tr>
</table>
`id`는 각각의 스터디를 구분하는 고유 번호입니다. `title`은 스터디 이름이고, `content`는 스터디에 대한 설명입니다.
## StudyEntity 작성
위에서 생각한 테이블을 Java 객체로 표현해봅시다.
```java
package com.ducami.studymate.domain.study.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "tb_studies")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudyEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String content;
}
```
### Entity는 일반 Java 객체와 무엇이 다른가
Entity도 Java 객체입니다. 다만 `@Entity`가 붙은 객체는 JPA가 DB 테이블과 연결하고 영속성 컨텍스트에서 관리합니다.
<table header-row="true">
<tr>
<td>Entity 필드</td>
<td>DB 컬럼</td>
</tr>
<tr>
<td>`StudyEntity.id`</td>
<td>`tb_studies.id`</td>
</tr>
<tr>
<td>`StudyEntity.title`</td>
<td>`tb_studies.title`</td>
</tr>
<tr>
<td>`StudyEntity.content`</td>
<td>`tb_studies.content`</td>
</tr>
</table>
`@Table`은 연결할 테이블 이름을 지정합니다. `@Id`는 Primary Key로 사용할 필드를 표시하고, `@GeneratedValue`는 새로운 데이터를 저장할 때 ID를 생성하는 방식을 지정합니다.
### 기본 생성자가 필요한 이유
JPA 구현체는 DB에서 조회한 값으로 Entity 객체를 만들어야 합니다. 이를 위해 Entity에는 `public` 또는 `protected` 기본 생성자가 필요합니다.
`@NoArgsConstructor(access = AccessLevel.PROTECTED)`를 사용하면 Lombok이 `protected StudyEntity() { }` 형태의 생성자를 만듭니다. JPA에는 객체를 생성할 통로를 제공하면서 외부 코드가 의미 없는 빈 Entity를 쉽게 만들지 못하게 합니다.
## StudyRepository 작성
이제 Study 데이터에 접근할 Repository를 작성해봅시다.
```java
package com.ducami.studymate.domain.study.repository;

import com.ducami.studymate.domain.study.entity.StudyEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudyRepository
        extends JpaRepository<StudyEntity, Long> {
}
```
### Interface를 구현하지 않았는데 왜 작동하는 걸까요?
`StudyRepository`에는 `findAll()`이나 `findById()`의 구현 코드가 없습니다. 여기에서 Chapter 00에서 배운 Interface와 구현체 개념이 실제 Spring 코드에 적용됩니다.
`StudyRepository`는 개발자가 선언한 Repository Interface이고, `JpaRepository`는 Spring Data JPA가 제공하는 Interface입니다. JPA 자체는 하나의 Interface가 아니라 ORM의 표준 명세와 API 묶음이며, 그 안에는 `EntityManager` 같은 Interface가 존재합니다. StudyMate에서는 Hibernate가 JPA API를 실제로 구현합니다.
애플리케이션이 시작되면 Spring Data JPA가 `StudyRepository`를 분석해 Repository Proxy 객체를 만들고 Spring Bean으로 등록합니다. `StudyService`에는 우리가 직접 작성한 구현 클래스가 아니라 Spring Data JPA가 만든 객체가 주입됩니다.
따라서 다음과 같은 메서드를 직접 구현하지 않아도 사용할 수 있습니다.
```java
studyRepository.findAll();
studyRepository.findById(id);
```
`JpaRepository<StudyEntity, Long>`에서 `StudyEntity`는 Repository가 관리할 Entity이고, `Long`은 Entity ID의 타입입니다.
Repository를 사용한다고 SQL이 사라지는 것은 아닙니다. 개발자는 Repository 메서드를 사용하고, Spring Data JPA와 Hibernate가 뒤에서 JPA 호출과 SQL 실행을 처리합니다.
## Response DTO 작성
Entity를 그대로 반환하지 않고 API에 필요한 형태로 변환해봅시다.
목록에서는 스터디의 전체 내용보다 ID와 제목만 있으면 됩니다.
```java
@Getter
@RequiredArgsConstructor(access = AccessLevel.PRIVATE)
public class StudySummaryResponse {

    private final Long id;
    private final String title;

    public static StudySummaryResponse from(
            StudyEntity study
    ) {
        return new StudySummaryResponse(
                study.getId(),
                study.getTitle()
        );
    }
}
```
상세 조회에서는 내용도 함께 반환합니다.
```java
@Getter
@RequiredArgsConstructor(access = AccessLevel.PRIVATE)
public class StudyResponse {

    private final Long id;
    private final String title;
    private final String content;

    public static StudyResponse from(
            StudyEntity study
    ) {
        return new StudyResponse(
                study.getId(),
                study.getTitle(),
                study.getContent()
        );
    }
}
```
### Entity를 그대로 응답하지 않는 이유
Entity는 DB 저장 구조와 JPA가 관리하는 상태를 표현합니다. Response DTO는 클라이언트에게 공개할 API 응답 형태를 표현합니다.
Entity에 내부 관리용 필드나 연관관계가 추가되었을 때 이를 그대로 반환하면 공개할 필요가 없는 값이 응답에 포함되거나 JSON 변환 과정이 복잡해질 수 있습니다. 목록 화면처럼 일부 값만 필요한 경우에도 Entity 전체를 반환하면 불필요한 데이터가 전달됩니다.
DTO를 분리하면 DB 구조가 변경되더라도 외부 API에 공개할 값을 별도로 관리할 수 있습니다.
### `from()`의 역할
`StudySummaryResponse.from(study)`는 `StudyEntity`를 `StudySummaryResponse`로 변환합니다. 변환 규칙을 DTO 안에 모아두기 때문에 Service에서 필드를 하나씩 조립하는 코드가 반복되지 않습니다.
`from()`은 `static` 메서드이므로 `StudySummaryResponse` 객체를 먼저 만들지 않고 클래스 이름으로 호출할 수 있습니다.
## StudyService 목록 조회
```java
package com.ducami.studymate.domain.study.service;

import com.ducami.studymate.domain.study.dto.StudySummaryResponse;
import com.ducami.studymate.domain.study.entity.StudyEntity;
import com.ducami.studymate.domain.study.repository.StudyRepository;
import java.util.ArrayList;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StudyService {

    private final StudyRepository studyRepository;

    public List<StudySummaryResponse> findAll() {
        List<StudyEntity> studies =
                studyRepository.findAll();
        List<StudySummaryResponse> responses =
                new ArrayList<>();

        for (StudyEntity study : studies) {
            StudySummaryResponse response =
                    StudySummaryResponse.from(study);
            responses.add(response);
        }

        return responses;
    }
}
```
Service는 DB에서 Study 목록을 조회하고, Entity 목록을 Response DTO 목록으로 변환한 뒤 Controller에 반환합니다.
Controller에서 Repository를 직접 호출할 수도 있지만 기능이 추가되면 검증, 권한 확인과 여러 DB 작업이 HTTP 요청 처리 코드에 섞일 수 있습니다. Service를 분리하면 기능을 처리하는 순서를 한곳에서 관리할 수 있습니다.
### `@Transactional(readOnly = true)`
`@Transactional(readOnly = true)`는 이 Service의 기본 작업이 조회라는 사실을 표현합니다. `readOnly = true`가 Java 코드의 변경을 무조건 막는 것은 아니며, DB Driver와 JPA 구현체에 읽기 전용 작업이라는 힌트를 전달합니다. Hibernate는 상황에 따라 불필요한 변경 감지를 줄일 수 있습니다.
트랜잭션과 변경 감지는 Chapter 02에서 수정 기능을 만들면서 더 자세히 확인합니다.
### Stream API로 작성한다면
현재는 Entity가 DTO로 변환되는 과정을 직접 확인하기 위해 `for`문을 사용했습니다. 같은 코드는 Stream API를 이용해 다음과 같이 작성할 수도 있습니다.
```java
return studyRepository.findAll()
        .stream()
        .map(StudySummaryResponse::from)
        .toList();
```
처음부터 짧은 코드만 외우기보다 `findAll()`의 결과가 어떻게 DTO 목록으로 바뀌는지 이해한 뒤 필요한 방식으로 작성하면 됩니다.
## StudyController 목록 조회
```java
package com.ducami.studymate.domain.study.controller;

import com.ducami.studymate.domain.study.dto.StudySummaryResponse;
import com.ducami.studymate.domain.study.service.StudyService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/studies")
@RequiredArgsConstructor
public class StudyController {

    private final StudyService studyService;

    @GetMapping
    public ResponseEntity<List<StudySummaryResponse>>
    findAll() {
        List<StudySummaryResponse> responses =
                studyService.findAll();

        return ResponseEntity.ok(responses);
    }
}
```
`@RestController`가 붙은 클래스는 Spring MVC가 HTTP 요청을 처리하는 Controller Bean으로 사용합니다. `@RequestMapping("/api/v1/studies")`는 클래스의 공통 경로를 지정하고, 추가 경로가 없는 `@GetMapping`과 합쳐져 `GET /api/v1/studies` Endpoint가 됩니다.
`ResponseEntity.ok(responses)`는 `200 OK` 상태 코드와 `responses`를 응답 Body에 담아 반환합니다. Spring MVC의 `HttpMessageConverter`와 Jackson이 DTO 목록을 JSON 배열로 직렬화합니다.
## 목록 조회
서버를 실행한 뒤 DB에 샘플 데이터를 넣고 다음 요청을 보내봅시다.
```javascript
GET /api/v1/studies
```
정상적으로 조회되면 다음과 같은 JSON 배열이 반환됩니다.
```json
[
  {
    "id": 1,
    "title": "Spring Boot 스터디"
  }
]
```
DB가 비어 있다면 오류가 아니라 빈 배열이 반환됩니다.
```json
[]
```
목록 조회는 `GET /api/v1/studies` 요청으로 시작합니다. `DispatcherServlet`이 요청을 `StudyController.findAll()`에 연결하고, Controller는 `StudyService.findAll()`을 호출합니다. Service가 `StudyRepository.findAll()`로 데이터를 조회하면 Hibernate가 `SELECT`를 실행합니다. 조회된 Entity 목록은 `StudySummaryResponse` 목록으로 변환되고 JSON으로 직렬화되어 `200 OK`로 반환됩니다.
## 상세 조회
이제 ID를 이용해 Study 한 개를 조회해봅시다.
Service에 다음 메서드를 추가합니다.
```java
public StudyResponse findById(Long id) {
    Optional<StudyEntity> studyOptional =
            studyRepository.findById(id);

    if (studyOptional.isEmpty()) {
        throw new IllegalArgumentException(
                "스터디가 존재하지 않습니다."
        );
    }

    StudyEntity study = studyOptional.get();
    return StudyResponse.from(study);
}
```
Controller에는 상세 조회 Endpoint를 추가합니다.
```java
@GetMapping("/{id}")
public ResponseEntity<StudyResponse> findById(
        @PathVariable Long id
) {
    StudyResponse response =
            studyService.findById(id);

    return ResponseEntity.ok(response);
}
```
`GET /api/v1/studies/1` 요청을 보내면 Spring MVC가 URL의 `1`을 `Long`으로 변환해 `id` 매개변수에 전달합니다.
### Optional이 필요한 이유
`findById(id)`는 `StudyEntity`를 바로 반환하지 않고 `Optional<StudyEntity>`를 반환합니다. 전달받은 ID에 해당하는 Study가 DB에 없을 수도 있기 때문입니다.
현재는 `isEmpty()`로 값이 없는지 먼저 확인하고, 값이 있다면 `get()`으로 Entity를 꺼냅니다. 존재 여부를 확인하지 않고 `get()`을 호출하면 값이 없을 때 별도의 예외가 발생합니다.
이후에는 `orElseThrow()`를 이용해 더 짧게 작성할 수도 있지만, 지금은 조회 결과가 있을 때와 없을 때의 흐름을 직접 나누어 확인합니다.
상세 조회는 `GET /api/v1/studies/1`처럼 URL에 ID를 포함합니다. `DispatcherServlet`이 요청을 Controller에 연결하면서 `{id}`를 변환하고, Repository는 `findById(1)`로 데이터를 조회합니다. Study가 존재하면 `StudyResponse`로 변환한 뒤 JSON으로 직렬화해 `200 OK`로 응답합니다.
## 현재 예외 처리의 한계
`IllegalArgumentException`을 발생시킨다고 자동으로 `404 Not Found`가 반환되는 것은 아닙니다. 현재는 Java 예외를 어떤 HTTP 상태 코드와 JSON으로 바꿀지 정하지 않았기 때문에 Spring의 기본 오류 응답이나 `500 Internal Server Error`가 반환될 수 있습니다.
지금은 Study가 없을 수 있다는 상황을 코드로 구분하는 것까지만 확인합니다. Chapter 04에서는 `StudyNotFoundException`과 전역 예외 처리를 추가해 이 실패를 `404 Not Found` 응답으로 바꿉니다.
## 다음 챕터
현재는 DB에 저장된 Study를 조회할 수 있습니다. 다음 챕터에서는 새로운 Study를 생성하고, 기존 Study를 수정하거나 삭제하는 기능을 추가합니다. 이 과정에서 `@RequestBody`, Validation, 트랜잭션과 JPA 변경 감지를 학습합니다.
## 공식 참고 문서
- [Spring MVC Annotated Controllers](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html)
- [Spring MVC Request Mapping](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html)
- [Spring Data JPA](https://docs.spring.io/spring-data/jpa/reference/jpa.html)
- [Spring Data JPA Transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)
