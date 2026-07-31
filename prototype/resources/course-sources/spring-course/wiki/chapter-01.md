# Chapter 01. Study 조회 API와 요청 흐름

이번 Chapter부터 실제 StudyMate API를 구현합니다. 처음부터 생성·수정·삭제를 모두 만들지 않습니다. DB에 저장된 Study를 조회하면서 하나의 요청이 Spring MVC, Service, Repository와 JPA를 거쳐 응답으로 돌아오는 흐름을 먼저 완성합니다.

## 학습 목표

- `GET /api/v1/studies` 목록 조회를 구현합니다.
- `GET /api/v1/studies/{id}` 상세 조회를 구현합니다.
- Entity, Repository, DTO, Service와 Controller의 책임을 구분합니다.
- Java 객체가 JSON 응답으로 직렬화되는 흐름을 설명합니다.

## 01-1. 이번 Chapter의 API

| 기능 | 메서드 | 경로 | 정상 상태 |
| --- | --- | --- | --- |
| Study 목록 조회 | `GET` | `/api/v1/studies` | `200 OK` |
| Study 상세 조회 | `GET` | `/api/v1/studies/{id}` | `200 OK` |

목록에서는 ID와 제목을 반환하고, 상세에서는 내용까지 반환합니다. 같은 Entity를 조회하더라도 화면이 필요로 하는 데이터가 다르기 때문에 Response DTO를 분리합니다.

## 01-2. 요청이 처리되는 전체 흐름

클라이언트가 Controller 메서드를 직접 실행하는 것은 아닙니다.

```text
GET /api/v1/studies
→ 내장 Tomcat이 HTTP 요청 수신
→ DispatcherServlet이 요청 정보 확인
→ StudyController.findAll() 선택
→ StudyService.findAll() 호출
→ StudyRepository.findAll() 호출
→ Hibernate가 SELECT 실행
→ StudyEntity 목록 반환
→ StudySummaryResponse 목록으로 변환
→ Jackson이 JSON 배열로 직렬화
→ 200 OK 응답
```

`DispatcherServlet`은 Spring MVC의 중앙 진입점입니다. 애플리케이션 시작 시 등록된 요청 매핑을 바탕으로 HTTP 메서드와 경로에 맞는 Controller 메서드를 찾습니다.

## 01-3. 데이터 구조 먼저 정하기

코드를 만들기 전에 저장할 값과 응답할 값을 정합니다.

| id | title | content |
| ---: | --- | --- |
| 1 | Spring Boot 스터디 | 매주 월요일 진행 |

`id`는 Study 한 건을 구분하는 식별자입니다. `title`은 스터디 이름이고 `content`는 상세 설명입니다.

## 01-4. StudyEntity 작성

파일을 만듭니다.

```text
src/main/java/com/ducami/studymate/domain/study/entity/StudyEntity.java
```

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

    @Column(nullable = false, length = 100)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String content;
}
```

Entity도 Java 객체입니다. 다만 `@Entity`가 붙은 클래스는 JPA가 테이블과 연결하고 영속성 컨텍스트에서 관리합니다.

| Java 필드 | DB 컬럼 |
| --- | --- |
| `StudyEntity.id` | `tb_studies.id` |
| `StudyEntity.title` | `tb_studies.title` |
| `StudyEntity.content` | `tb_studies.content` |

`@GeneratedValue(strategy = GenerationType.IDENTITY)`는 새 데이터를 저장할 때 DB의 자동 증가 값을 사용해 ID를 생성하도록 합니다.

JPA 구현체는 DB 조회 결과로 Entity 객체를 만들어야 하므로 기본 생성자가 필요합니다. `protected` 생성자는 JPA에는 객체 생성 경로를 제공하면서, 애플리케이션 코드가 의미 없는 빈 Entity를 쉽게 만들지 못하게 합니다.

## 01-5. StudyRepository 작성

```text
src/main/java/com/ducami/studymate/domain/study/repository/StudyRepository.java
```

```java
package com.ducami.studymate.domain.study.repository;

import com.ducami.studymate.domain.study.entity.StudyEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudyRepository
        extends JpaRepository<StudyEntity, Long> {
}
```

직접 `findAll()`이나 `findById()`를 구현하지 않았지만 사용할 수 있습니다. 애플리케이션이 시작되면 Spring Data JPA가 Repository Interface를 분석해 Proxy 객체를 만들고 Bean으로 등록하기 때문입니다.

```java
studyRepository.findAll();
studyRepository.findById(id);
```

`JpaRepository<StudyEntity, Long>`에서 첫 번째 타입은 관리할 Entity이고 두 번째 타입은 Entity ID의 타입입니다.

Repository를 사용한다고 SQL이 사라지는 것은 아닙니다. 개발자는 Repository API를 호출하고, Spring Data JPA와 Hibernate가 실제 JPA 호출과 SQL 실행을 처리합니다.

## 01-6. Response DTO 분리

목록 응답 파일을 만듭니다.

```text
src/main/java/com/ducami/studymate/domain/study/dto/response/StudySummaryResponse.java
```

```java
package com.ducami.studymate.domain.study.dto.response;

import com.ducami.studymate.domain.study.entity.StudyEntity;

public record StudySummaryResponse(
        Long id,
        String title
) {
    public static StudySummaryResponse from(StudyEntity study) {
        return new StudySummaryResponse(
                study.getId(),
                study.getTitle()
        );
    }
}
```

상세 응답도 만듭니다.

```java
package com.ducami.studymate.domain.study.dto.response;

import com.ducami.studymate.domain.study.entity.StudyEntity;

public record StudyResponse(
        Long id,
        String title,
        String content
) {
    public static StudyResponse from(StudyEntity study) {
        return new StudyResponse(
                study.getId(),
                study.getTitle(),
                study.getContent()
        );
    }
}
```

Entity는 DB 저장 구조와 JPA가 관리하는 상태를 표현합니다. Response DTO는 외부에 공개할 API 계약을 표현합니다.

Entity를 그대로 반환하면 내부 필드나 연관관계가 의도하지 않게 응답에 포함될 수 있고, DB 구조 변경이 외부 API에 직접 영향을 줄 수 있습니다. 목록처럼 일부 값만 필요한 경우에도 불필요한 데이터가 전달됩니다.

`from()`은 Entity를 Response DTO로 바꾸는 규칙을 DTO 내부에 모읍니다.

## 01-7. StudyService 목록 조회

```text
src/main/java/com/ducami/studymate/domain/study/service/StudyService.java
```

```java
package com.ducami.studymate.domain.study.service;

import com.ducami.studymate.domain.study.dto.response.StudyResponse;
import com.ducami.studymate.domain.study.dto.response.StudySummaryResponse;
import com.ducami.studymate.domain.study.entity.StudyEntity;
import com.ducami.studymate.domain.study.repository.StudyRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class StudyService {

    private final StudyRepository studyRepository;

    public List<StudySummaryResponse> findAll() {
        List<StudyEntity> studies = studyRepository.findAll();
        List<StudySummaryResponse> responses = new ArrayList<>();

        for (StudyEntity study : studies) {
            responses.add(StudySummaryResponse.from(study));
        }

        return responses;
    }

    public StudyResponse findById(Long id) {
        Optional<StudyEntity> studyOptional = studyRepository.findById(id);

        if (studyOptional.isEmpty()) {
            throw new IllegalArgumentException(
                    "스터디가 존재하지 않습니다."
            );
        }

        return StudyResponse.from(studyOptional.get());
    }
}
```

Service는 기능을 처리하는 순서를 관리합니다. Controller에서 Repository를 바로 호출할 수도 있지만, 기능이 늘어나면 검증, 권한 확인과 여러 DB 작업이 HTTP 코드에 섞입니다. Service를 분리하면 Controller는 HTTP에, Service는 기능 흐름에 집중할 수 있습니다.

`@Transactional(readOnly = true)`는 이 클래스의 기본 작업이 조회임을 표현합니다. Java 객체 변경을 강제로 막는 기능은 아니며, DB Driver와 JPA 구현체에 읽기 전용 작업이라는 힌트를 전달합니다.

변환 과정을 이해한 뒤에는 Stream으로 줄일 수 있습니다.

```java
return studyRepository.findAll()
        .stream()
        .map(StudySummaryResponse::from)
        .toList();
```

처음부터 짧은 코드만 외우기보다 Repository 결과가 DTO 목록으로 바뀌는 과정을 먼저 이해합니다.

## 01-8. StudyController 작성

```text
src/main/java/com/ducami/studymate/domain/study/controller/StudyController.java
```

```java
package com.ducami.studymate.domain.study.controller;

import com.ducami.studymate.domain.study.dto.response.StudyResponse;
import com.ducami.studymate.domain.study.dto.response.StudySummaryResponse;
import com.ducami.studymate.domain.study.service.StudyService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/studies")
@RequiredArgsConstructor
public class StudyController {

    private final StudyService studyService;

    @GetMapping
    public ResponseEntity<List<StudySummaryResponse>> findAll() {
        return ResponseEntity.ok(studyService.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<StudyResponse> findById(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(studyService.findById(id));
    }
}
```

`@RequestMapping("/api/v1/studies")`는 공통 경로를 선언합니다. 추가 경로가 없는 `@GetMapping`과 합쳐져 목록 Endpoint가 되고, `@GetMapping("/{id}")`와 합쳐져 상세 Endpoint가 됩니다.

`@PathVariable`은 URL의 값을 Java 매개변수로 전달합니다. `GET /api/v1/studies/1` 요청의 `1`은 `Long id`로 변환됩니다.

## 01-9. 조회할 샘플 데이터 준비

처음 확인할 때는 `src/main/resources/data.sql`을 사용할 수 있습니다.

```sql
INSERT INTO tb_studies(title, content)
VALUES ('Spring Boot 스터디', '매주 월요일 진행');

INSERT INTO tb_studies(title, content)
VALUES ('알고리즘 스터디', '매주 수요일 진행');
```

Hibernate가 테이블을 만든 뒤 `data.sql`을 실행하려면 로컬 학습 설정에서 초기화 순서를 지정할 수 있습니다.

```yaml
spring:
  jpa:
    defer-datasource-initialization: true
    hibernate:
      ddl-auto: create-drop
  sql:
    init:
      mode: always
```

이 설정은 로컬 실습용입니다. 운영 환경에서 `create-drop`을 사용하면 애플리케이션 종료 시 데이터가 사라지므로 그대로 사용하지 않습니다.

## 01-10. API 확인

서버를 실행합니다.

```bash
./gradlew bootRun
```

목록을 조회합니다.

```bash
curl -i http://localhost:8080/api/v1/studies
```

예상 Body는 다음과 같습니다.

```json
[
  {
    "id": 1,
    "title": "Spring Boot 스터디"
  },
  {
    "id": 2,
    "title": "알고리즘 스터디"
  }
]
```

상세를 조회합니다.

```bash
curl -i http://localhost:8080/api/v1/studies/1
```

```json
{
  "id": 1,
  "title": "Spring Boot 스터디",
  "content": "매주 월요일 진행"
}
```

## 01-11. 현재 예외 처리의 한계

존재하지 않는 ID에서 `IllegalArgumentException`을 던진다고 자동으로 `404 Not Found`가 되지는 않습니다. Java 예외를 어떤 HTTP 상태와 JSON 응답으로 바꿀지 아직 정하지 않았기 때문입니다.

이번 Chapter에서는 값이 없을 수 있다는 흐름을 분리하는 데 집중합니다. Chapter 04에서 `StudyNotFoundException`과 전역 예외 처리기를 추가해 `404` 응답으로 바꿉니다.

## 직접 확인하기

`StudyQueryControllerTest`를 작성해 다음 조건을 검증합니다.

1. 목록 요청은 `200 OK`와 JSON 배열을 반환합니다.
2. 상세 요청은 `id`, `title`, `content`를 반환합니다.
3. 목록 응답에는 상세 `content`가 포함되지 않습니다.
4. 없는 ID의 현재 응답을 기록해 Chapter 04에서 비교합니다.

```bash
./gradlew test --tests '*StudyQueryControllerTest'
```

## 학습 확인

- `GET /api/v1/studies`가 처리되는 순서를 Tomcat부터 JSON 응답까지 설명할 수 있나요?
- Repository Interface의 구현 클래스를 직접 작성하지 않아도 되는 이유를 설명할 수 있나요?
- 목록 DTO와 상세 DTO를 분리한 이유를 설명할 수 있나요?
- `Optional`이 상세 조회에서 필요한 이유를 설명할 수 있나요?

## 다음 Chapter

다음 Chapter에서는 JSON Body를 Request DTO로 받고, Validation과 쓰기 트랜잭션을 사용해 Study 생성·수정·삭제를 구현합니다.

## 공식 참고 문서

- [Spring MVC Request Mapping](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-requestmapping.html)
- [Spring MVC Response Body](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/responsebody.html)
- [Spring Data JPA Repositories](https://docs.spring.io/spring-data/jpa/reference/repositories.html)
- [Spring Data JPA Transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)
