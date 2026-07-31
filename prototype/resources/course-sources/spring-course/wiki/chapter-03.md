# Chapter 03. Study별 Todo와 Entity 연관관계

Chapter 02까지는 Study 한 종류의 데이터만 다뤘습니다. 사용자가 스터디 안에서 해야 할 일을 관리하려면 Todo가 필요합니다. Todo는 어느 Study에 속하는지 반드시 구분해야 하므로 DB와 Java 객체에 관계를 표현해야 합니다.

## 학습 목표

- Study와 Todo의 `1:N`, `N:1` 관계를 설명합니다.
- Todo 테이블의 `study_id` Foreign Key를 설계합니다.
- `@ManyToOne`, `@JoinColumn`과 `FetchType.LAZY`를 적용합니다.
- Study 하위 Todo CRUD API를 구현합니다.

## 03-1. 이번 Chapter의 API

| 기능 | 메서드 | 경로 |
| --- | --- | --- |
| Study의 Todo 목록 | `GET` | `/api/v1/studies/{studyId}/todos` |
| Todo 상세 | `GET` | `/api/v1/studies/{studyId}/todos/{todoId}` |
| Todo 생성 | `POST` | `/api/v1/studies/{studyId}/todos` |
| Todo 내용 수정 | `PUT` | `/api/v1/studies/{studyId}/todos/{todoId}` |
| Todo 상태 변경 | `PATCH` | `/api/v1/studies/{studyId}/todos/{todoId}/status` |
| Todo 삭제 | `DELETE` | `/api/v1/studies/{studyId}/todos/{todoId}` |

URL은 Todo가 Study 아래에 속한다는 관계를 표현합니다.

```text
/api/v1/studies/1/todos
→ Study 1의 Todo 모음

/api/v1/studies/1/todos/10
→ Study 1에 속한 Todo 10
```

경로에 `studyId`와 `todoId`가 모두 있으므로 서비스는 Todo가 실제로 해당 Study에 속하는지도 확인해야 합니다.

## 03-2. DB 관계부터 설계하기

Study 테이블입니다.

| id | title |
| ---: | --- |
| 1 | Spring Boot 스터디 |

Todo 테이블입니다.

| id | study_id | content | status |
| ---: | ---: | --- | --- |
| 10 | 1 | Entity 작성 | `PENDING` |
| 11 | 1 | Repository 작성 | `DONE` |

`tb_todos.study_id = 1`은 해당 Todo가 `tb_studies.id = 1`인 Study에 속한다는 뜻입니다.

Primary Key는 현재 테이블의 행을 고유하게 구분하고, Foreign Key는 다른 테이블의 행을 참조합니다.

```text
tb_todos.study_id
→ tb_studies.id 참조
```

DB에 Foreign Key 제약이 있으면 존재하지 않는 Study를 참조하는 Todo 저장을 막을 수 있습니다.

## 03-3. 같은 관계를 두 방향에서 읽기

Study 한 개에는 Todo 여러 개가 속할 수 있습니다.

| 기준 | 관계 |
| --- | --- |
| Study에서 여러 Todo를 봄 | `OneToMany`, 1:N |
| 여러 Todo가 하나의 Study를 참조 | `ManyToOne`, N:1 |

두 표현은 서로 다른 관계가 아니라 같은 DB 관계를 반대 방향에서 읽은 것입니다.

## 03-4. TodoStatus enum

```text
src/main/java/com/ducami/studymate/domain/todo/enums/TodoStatus.java
```

```java
package com.ducami.studymate.domain.todo.enums;

public enum TodoStatus {
    PENDING,
    DONE
}
```

상태를 자유로운 문자열로 두면 `DONE`, `done`, `finish`처럼 같은 의미가 여러 값으로 저장될 수 있습니다. enum은 가능한 값을 Java 타입으로 제한합니다.

## 03-5. TodoEntity 작성

```text
src/main/java/com/ducami/studymate/domain/todo/entity/TodoEntity.java
```

```java
package com.ducami.studymate.domain.todo.entity;

import com.ducami.studymate.domain.study.entity.StudyEntity;
import com.ducami.studymate.domain.todo.enums.TodoStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "tb_todos")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TodoEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "study_id", nullable = false)
    private StudyEntity study;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TodoStatus status;

    private TodoEntity(StudyEntity study, String content) {
        this.study = study;
        this.content = content;
        this.status = TodoStatus.PENDING;
    }

    public static TodoEntity create(
            StudyEntity study,
            String content
    ) {
        return new TodoEntity(study, content);
    }

    public void updateContent(String content) {
        this.content = content;
    }

    public void changeStatus(TodoStatus status) {
        this.status = status;
    }
}
```

## 03-6. `@ManyToOne`과 `@JoinColumn`

```java
@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "study_id", nullable = false)
private StudyEntity study;
```

Java에서는 `TodoEntity.study`가 `StudyEntity` 객체를 참조합니다. DB에는 객체 전체가 한 컬럼에 들어가지 않고, `study_id` Foreign Key가 저장됩니다.

`@ManyToOne`은 여러 Todo가 Study 하나를 참조한다는 객체 관계를 JPA에 알립니다. `@JoinColumn`은 관계를 저장할 Todo 테이블의 Foreign Key 컬럼을 지정합니다.

## 03-7. 왜 Todo가 연관관계의 주인인가

JPA 양방향 관계에서 DB Foreign Key 값을 실제로 관리하는 필드를 연관관계의 주인이라고 합니다.

Foreign Key는 `tb_todos.study_id`에 있고 이를 변경하는 Java 필드는 `TodoEntity.study`입니다. 따라서 Todo 쪽이 관계를 저장하는 주인입니다.

연관관계의 주인은 더 중요하거나 상위에 있는 객체라는 뜻이 아닙니다. 어느 필드의 변경이 DB Foreign Key에 반영되는지 나타내는 매핑 개념입니다.

## 03-8. `FetchType.LAZY`

Todo를 조회할 때 Study 정보가 항상 필요하지는 않습니다. LAZY는 연관된 Study를 실제로 사용할 때 조회하도록 요청하는 전략입니다.

```text
Todo 목록 조회
→ 우선 Todo 데이터 조회
→ 코드에서 Study 정보에 접근
→ 필요한 경우 Study 추가 조회
```

LAZY는 JPA Provider에 대한 힌트입니다. 실제 SQL은 조회 방식, 트랜잭션과 영속성 컨텍스트 상태에 따라 달라질 수 있으므로 SQL 로그로 확인합니다.

목록의 Todo마다 Study를 별도 조회하면 N+1 문제가 생길 수 있습니다. 이번 Chapter에서는 기본 동작을 이해하고, Fetch Join과 조회 최적화는 심화 학습으로 남깁니다.

## 03-9. Study에서 Todo 목록 보기

기능상 Study 객체에서도 Todo 목록을 탐색해야 할 때만 반대 방향을 추가합니다.

```java
@OneToMany(mappedBy = "study")
private List<TodoEntity> todos = new ArrayList<>();
```

`mappedBy = "study"`에는 DB 컬럼명 `study_id`가 아니라 관계를 소유하는 Java 필드명 `TodoEntity.study`를 작성합니다.

Todo에서 Study만 참조하는 단방향 관계만으로도 Foreign Key 저장과 Todo API 구현은 가능합니다. 양방향 관계는 편리하지만 양쪽 객체 상태를 맞춰야 하고 JSON 직렬화와 조회가 복잡해질 수 있으므로 실제 요구가 있을 때 추가합니다.

`cascade`와 `orphanRemoval`도 생명주기가 정말 함께 움직이는 관계에서만 선택합니다. 옵션을 이해하지 않고 `CascadeType.ALL`을 기본값처럼 붙이지 않습니다.

## 03-10. enum 저장 방식

```java
@Enumerated(EnumType.STRING)
private TodoStatus status;
```

`STRING`은 DB에 `PENDING`, `DONE`이라는 이름을 저장합니다. `ORDINAL`은 선언 순서인 0, 1을 저장하므로 enum 순서를 바꾸면 기존 데이터 의미가 달라질 수 있습니다. 상태처럼 의미가 중요한 값은 문자열 저장이 유지보수하기 쉽습니다.

## 03-11. TodoRepository 작성

```text
src/main/java/com/ducami/studymate/domain/todo/repository/TodoRepository.java
```

```java
package com.ducami.studymate.domain.todo.repository;

import com.ducami.studymate.domain.todo.entity.TodoEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TodoRepository
        extends JpaRepository<TodoEntity, Long> {

    List<TodoEntity> findAllByStudyIdOrderByIdAsc(Long studyId);

    Optional<TodoEntity> findByIdAndStudyId(
            Long todoId,
            Long studyId
    );
}
```

Query Method 이름은 의미 단위로 나눠 읽습니다.

```text
findAll
ByStudyId
OrderByIdAsc
```

여러 Todo를 Study ID 조건으로 찾고 ID 오름차순으로 정렬한다는 의미입니다.

상세 조회에서 `findById(todoId)`만 사용하면 URL의 `studyId`와 실제 Todo 소속이 일치하는지 추가로 검사해야 합니다. `findByIdAndStudyId`는 두 조건을 Query에 함께 표현합니다.

## 03-12. Request와 Response DTO

생성 요청 예시입니다.

```java
public record CreateTodoRequest(
        @NotBlank(message = "할 일 내용은 필수입니다.")
        @Size(max = 1000, message = "할 일은 1000자 이하여야 합니다.")
        String content
) {
}
```

상태 변경 요청입니다.

```java
public record ChangeTodoStatusRequest(
        @NotNull(message = "상태는 필수입니다.")
        TodoStatus status
) {
}
```

응답은 Study 전체 Entity를 포함하지 않고 필요한 식별자만 노출합니다.

```java
public record TodoResponse(
        Long id,
        Long studyId,
        String content,
        TodoStatus status
) {
    public static TodoResponse from(TodoEntity todo) {
        return new TodoResponse(
                todo.getId(),
                todo.getStudy().getId(),
                todo.getContent(),
                todo.getStatus()
        );
    }
}
```

## 03-13. Todo 생성 Service

Todo를 만들기 전에 부모 Study가 존재하는지 확인합니다.

```java
@Transactional
public Long create(
        Long studyId,
        CreateTodoRequest request
) {
    StudyEntity study = studyRepository.findById(studyId)
            .orElseThrow(() -> new IllegalArgumentException(
                    "스터디가 존재하지 않습니다."
            ));

    TodoEntity todo = TodoEntity.create(
            study,
            request.content()
    );

    return todoRepository.save(todo).getId();
}
```

`studyId` 숫자만 Todo에 저장하는 대신 관리되는 `StudyEntity`를 참조로 전달합니다. JPA는 이 관계를 `study_id` Foreign Key로 저장합니다.

## 03-14. 목록과 상세 조회

```java
@Transactional(readOnly = true)
public List<TodoResponse> findAll(Long studyId) {
    if (!studyRepository.existsById(studyId)) {
        throw new IllegalArgumentException(
                "스터디가 존재하지 않습니다."
        );
    }

    return todoRepository.findAllByStudyIdOrderByIdAsc(studyId)
            .stream()
            .map(TodoResponse::from)
            .toList();
}
```

상세 조회는 반복되는 조건 조회를 helper로 분리할 수 있습니다.

```java
private TodoEntity getTodo(Long studyId, Long todoId) {
    return todoRepository.findByIdAndStudyId(todoId, studyId)
            .orElseThrow(() -> new IllegalArgumentException(
                    "할 일을 찾을 수 없습니다."
            ));
}
```

이 helper를 상세 조회, 수정, 상태 변경과 삭제에서 재사용합니다.

## 03-15. 상태 변경과 내용 수정

내용 전체를 교체하는 요청은 `PUT`으로 구현합니다.

```java
@Transactional
public void updateContent(
        Long studyId,
        Long todoId,
        UpdateTodoRequest request
) {
    TodoEntity todo = getTodo(studyId, todoId);
    todo.updateContent(request.content());
}
```

상태만 바꾸는 요청은 `PATCH`로 분리합니다.

```java
@Transactional
public void changeStatus(
        Long studyId,
        Long todoId,
        ChangeTodoStatusRequest request
) {
    TodoEntity todo = getTodo(studyId, todoId);
    todo.changeStatus(request.status());
}
```

두 메서드 모두 영속 Entity의 상태를 바꾸므로 트랜잭션 종료 시 Dirty Checking으로 UPDATE가 실행됩니다.

## 03-16. Controller 경로 구성

```java
@RestController
@RequestMapping("/api/v1/studies/{studyId}/todos")
@RequiredArgsConstructor
public class TodoController {

    private final TodoService todoService;

    @GetMapping
    public ResponseEntity<List<TodoResponse>> findAll(
            @PathVariable Long studyId
    ) {
        return ResponseEntity.ok(todoService.findAll(studyId));
    }

    @PostMapping
    public ResponseEntity<Void> create(
            @PathVariable Long studyId,
            @Valid @RequestBody CreateTodoRequest request
    ) {
        todoService.create(studyId, request);
        return ResponseEntity.status(HttpStatus.CREATED).build();
    }
}
```

나머지 상세·수정·상태 변경·삭제도 같은 공통 경로 아래에 연결합니다.

## 직접 확인하기

다음 관계 시나리오를 테스트합니다.

1. 존재하는 Study에 Todo를 생성합니다.
2. 생성된 Todo의 `study_id`가 부모 Study를 참조하는지 확인합니다.
3. Study별 목록에는 해당 Study의 Todo만 포함되는지 확인합니다.
4. 다른 Study ID를 경로에 넣어 같은 Todo를 조회하거나 수정할 수 없는지 확인합니다.
5. 상태를 `PENDING`에서 `DONE`으로 변경합니다.
6. Todo를 삭제한 뒤 상세 조회가 실패하는지 확인합니다.

```bash
./gradlew test --tests '*TodoControllerTest'
```

## 학습 확인

- `1:N`과 `N:1`이 같은 관계를 어느 기준에서 읽은 표현인지 설명할 수 있나요?
- `@JoinColumn(name = "study_id")`가 Java 필드와 DB 컬럼을 어떻게 연결하는지 설명할 수 있나요?
- `mappedBy`에 Java 필드명을 작성하는 이유를 설명할 수 있나요?
- 경로의 `studyId`와 Todo의 실제 소속을 함께 검증해야 하는 이유를 설명할 수 있나요?

## 다음 Chapter

다음 Chapter에서는 Study와 Todo에서 발생하는 오류를 사용자 정의 예외로 바꾸고, 성공·실패 응답을 공통 구조로 정리합니다.

## 공식 참고 문서

- [Jakarta Persistence ManyToOne](https://jakarta.ee/specifications/persistence/)
- [Spring Data JPA Query Methods](https://docs.spring.io/spring-data/jpa/reference/repositories/query-methods-details.html)
- [Spring Data JPA Entity Persistence](https://docs.spring.io/spring-data/jpa/reference/jpa/entity-persistence.html)
