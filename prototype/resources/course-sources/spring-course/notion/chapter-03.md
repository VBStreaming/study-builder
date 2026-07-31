<!-- notion-page-id: 3a26e559a650819bab6bf0b61c5dbe46 -->
<!-- source-title: 3️⃣ Chapter 03. 스터디별 Todo와 Entity 연관관계 -->
Chapter 02까지는 스터디 데이터 하나만 가지고 CRUD를 만들었습니다. 이제 사용자가 스터디 안에서 해야 할 일을 관리하려면 Todo라는 새로운 데이터가 필요합니다.
그런데 Todo는 혼자 존재할 수 없습니다. 어떤 스터디에 속한 Todo인지 구분해야 하기 때문에 Study와 Todo 사이의 관계를 DB와 Java 코드에 함께 표현해야 합니다.
예를 들어 Spring Boot 스터디 안에는 `Entity 작성하기`, `Repository 작성하기`, `API 테스트하기` 같은 여러 Todo가 들어갈 수 있습니다.
위 구조를 DB에 저장하면 Todo 테이블에는 `study_id`가 필요하고, Java에서는 `TodoEntity`가 `StudyEntity`를 참조하게 됩니다. 이번 챕터에서는 이 흐름을 따라가면서 Foreign Key, `@ManyToOne`, `@OneToMany`를 이해해봅시다.
DB의 관계가 아직 익숙하지 않다면 [DB 관계와 JPA 연관관계](https://app.notion.com/p/3a26e559a6508110aa08db06cbff0987)를 먼저 보고 시작하도록 합시다.
> 완성 결과는 [`chapter/03-todo`](https://github.com/DUCAMI-10th/studymate-sample/tree/chapter/03-todo) 브랜치에서 확인할 수 있습니다.
## 이번 챕터에서 만들 기능
<table header-row="true">
<tr>
<td>기능</td>
<td>메서드</td>
<td>경로</td>
</tr>
<tr>
<td>Study의 Todo 목록</td>
<td>`GET`</td>
<td>`/api/v1/studies/{studyId}/todos`</td>
</tr>
<tr>
<td>Todo 상세</td>
<td>`GET`</td>
<td>`/api/v1/studies/{studyId}/todos/{todoId}`</td>
</tr>
<tr>
<td>Todo 생성</td>
<td>`POST`</td>
<td>`/api/v1/studies/{studyId}/todos`</td>
</tr>
<tr>
<td>Todo 내용 수정</td>
<td>`PUT`</td>
<td>`/api/v1/studies/{studyId}/todos/{todoId}`</td>
</tr>
<tr>
<td>Todo 상태 변경</td>
<td>`PATCH`</td>
<td>`/api/v1/studies/{studyId}/todos/{todoId}/status`</td>
</tr>
<tr>
<td>Todo 삭제</td>
<td>`DELETE`</td>
<td>`/api/v1/studies/{studyId}/todos/{todoId}`</td>
</tr>
</table>
URL 자체가 Todo가 Study 아래에 속한다는 관계를 표현합니다.
<table header-row="true">
<tr>
<td>요청 경로</td>
<td>의미</td>
</tr>
<tr>
<td>`/api/v1/studies/1/todos`</td>
<td>Study 1의 Todo 목록</td>
</tr>
<tr>
<td>`/api/v1/studies/1/todos/10`</td>
<td>Study 1에 속한 Todo 10</td>
</tr>
</table>
## DB 관계부터 설계하기
### Study 테이블
<table header-row="true">
<tr>
<td>id</td>
<td>title</td>
</tr>
<tr>
<td>1</td>
<td>Spring Boot 스터디</td>
</tr>
</table>
### Todo 테이블
<table header-row="true">
<tr>
<td>id</td>
<td>study_id</td>
<td>content</td>
<td>status</td>
</tr>
<tr>
<td>10</td>
<td>1</td>
<td>Entity 작성</td>
<td>`PENDING`</td>
</tr>
<tr>
<td>11</td>
<td>1</td>
<td>Repository 작성</td>
<td>`DONE`</td>
</tr>
</table>
`tb_todos.study_id`는 `tb_studies.id`를 참조합니다. 따라서 Todo 10의 `study_id`가 1이라면 해당 Todo는 Study 1에 속합니다.
### PK와 FK
<table header-row="true">
<tr>
<td>키</td>
<td>역할</td>
<td>현재 예시</td>
</tr>
<tr>
<td>Primary Key</td>
<td>현재 테이블의 행을 고유하게 구분합니다.</td>
<td>`tb_todos.id`</td>
</tr>
<tr>
<td>Foreign Key</td>
<td>다른 테이블의 행을 참조합니다.</td>
<td>`tb_todos.study_id → tb_studies.id`</td>
</tr>
</table>
외래 키는 단순한 숫자가 아니라 테이블 사이 관계를 저장합니다. DB 제약 조건이 있다면 존재하지 않는 Study ID를 참조하는 Todo 저장을 막을 수 있습니다.
## 관계의 방향 읽기
Study 한 개에는 Todo 여러 개가 속할 수 있습니다.
Study를 기준으로 보면 Study 한 개에 여러 Todo가 연결되므로 `1:N`, 즉 `OneToMany` 관계입니다.
Todo 여러 개는 각각 하나의 Study를 참조합니다.
Todo를 기준으로 보면 여러 Todo가 Study 한 개를 참조하므로 `N:1`, 즉 `ManyToOne` 관계입니다.
두 관계는 별개가 아니라 같은 DB 관계를 서로 다른 방향에서 읽은 표현입니다.
## 이번 챕터의 학습 순서
1. `TodoStatus` enum을 작성합니다.
2. `TodoEntity`의 단순 필드를 작성합니다.
3. Todo에서 Study를 참조하는 단방향 관계를 추가합니다.
4. 애플리케이션을 실행해 Foreign Key를 확인합니다.
5. 실제로 필요하다면 Study에서 Todo 목록을 보는 반대 방향을 추가합니다.
6. `TodoRepository`를 작성합니다.
7. Request·Response DTO를 작성합니다.
8. Todo 생성과 목록 조회를 구현합니다.
9. 상세 조회, 수정, 상태 변경과 삭제를 추가합니다.
10. 반복된 조회 코드를 helper로 리팩터링합니다.
11. LAZY와 cascade 동작을 실험합니다.
처음부터 양방향 연관관계와 모든 옵션을 한 번에 입력하지 않습니다. Todo가 Study를 참조하는 최소 관계부터 만들고, 각 설정이 필요한 시점에 추가합니다.
## Todo 데이터 설계
## TodoStatus enum 작성
```java
package com.ducami.studymate.domain.todo.enums;

public enum TodoStatus {
    PENDING,
    DONE
}
```
Todo 상태를 자유로운 문자열로 두면 `"DONE"`, `"done"`, `"finish"`, `"완료"`처럼 같은 의미가 여러 표현으로 들어갈 수 있습니다.
Enum은 가능한 값을 타입으로 제한합니다.
```java
TodoStatus status = TodoStatus.PENDING;
```
컴파일러와 IDE가 가능한 값을 알 수 있고, 잘못된 문자열 사용을 줄일 수 있습니다.
## TodoEntity의 기본 필드 작성
```java
@Getter
@Entity
@Table(name = "tb_todos")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class TodoEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TodoStatus status;
}
```
### `@Enumerated(EnumType.STRING)`
`STRING`을 사용하면 DB에 `PENDING`, `DONE`이라는 이름이 저장됩니다. 반대로 `ORDINAL`을 사용하면 선언 순서에 따라 `PENDING = 0`, `DONE = 1`처럼 숫자가 저장됩니다.
나중에 enum 중간에 새로운 값을 추가하거나 순서를 바꾸면 기존 숫자의 의미가 달라질 수 있습니다. 상태처럼 의미가 중요한 값은 `STRING` 저장이 읽고 유지하기 쉽습니다.
## Todo와 스터디 연결
## Todo에서 Study 참조하기
```java
@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "study_id", nullable = false)
private StudyEntity study;
```
### `@ManyToOne`
여러 Todo가 하나의 Study를 참조한다는 객체 관계를 JPA에 알려 줍니다.
Java 객체에서는 `TodoEntity.study` 필드가 `StudyEntity` 객체를 참조합니다.
DB에서는 객체 전체가 컬럼 하나에 들어가지 않습니다. `@JoinColumn`으로 지정한 외래 키가 저장됩니다.
이 객체 참조는 DB에서 `tb_todos.study_id` Foreign Key로 저장됩니다.
### `@JoinColumn`
```java
@JoinColumn(name = "study_id", nullable = false)
```
- `name`: Todo 테이블의 FK 컬럼명
- `nullable = false`: Study 없이 Todo를 저장할 수 없음
## 왜 Todo가 연관관계의 주인인가
JPA 양방향 관계에서는 DB의 FK 값을 실제로 관리하는 쪽을 연관관계의 주인이라고 부릅니다.
Foreign Key는 `tb_todos.study_id`에 있고, 이 값을 변경하는 Java 필드는 `TodoEntity.study`입니다. 따라서 Todo 쪽이 연관관계의 주인이 됩니다.
```java
@ManyToOne
@JoinColumn(name = "study_id")
private StudyEntity study;
```
연관관계의 주인은 더 중요한 객체라는 뜻이 아닙니다. **어느 필드의 변경이 DB 외래 키 값에 반영되는가**를 나타내는 JPA 매핑 개념입니다.
## `FetchType.LAZY`
```java
@ManyToOne(fetch = FetchType.LAZY)
```
Todo를 조회할 때 Study 정보가 항상 필요하지 않을 수 있습니다. LAZY는 연관된 Study를 실제로 접근할 때 조회하도록 요청하는 전략입니다.
LAZY 관계에서는 Todo 목록을 조회할 때 우선 Todo 데이터를 가져오고, 코드에서 실제 Study 정보에 접근하는 시점에 Study 조회가 추가될 수 있습니다.
Jakarta Persistence에서 LAZY는 Provider에 대한 힌트입니다. 실제 SQL은 조회 방식, 트랜잭션과 영속성 컨텍스트 상태에 따라 달라질 수 있으므로 SQL 로그로 확인합니다.
### 지연 로딩의 주의점
트랜잭션 밖에서 아직 로딩되지 않은 연관 객체에 접근하면 문제가 발생할 수 있습니다. 또한 목록의 각 Todo마다 Study를 따로 조회하면 N+1 문제가 생길 수 있습니다.
이번 Chapter에서는 LAZY의 기본 동작을 확인하고, Fetch Join과 N+1 최적화는 이후 심화 주제로 남깁니다.
## Study에서 Todo 목록 보기
기능상 Study 객체에서도 Todo 목록이 필요하다면 반대 방향을 추가합니다.
```java
@OneToMany(
        mappedBy = "study",
        cascade = CascadeType.ALL,
        orphanRemoval = true
)
private List<TodoEntity> todos = new ArrayList<>();
```
### `mappedBy = "study"`
`mappedBy`에는 DB 컬럼명인 `study_id`가 아니라 관계를 소유하는 **Java 필드명**을 작성합니다.
```java
// TodoEntity
private StudyEntity study;
```
`mappedBy = "study"`는 `TodoEntity.study` 필드가 Foreign Key 관계를 관리한다는 뜻입니다.
Study의 `todos` 컬렉션은 관계의 반대쪽이며, 자체적으로 별도의 FK를 만들지 않습니다.
### 양방향 관계가 항상 필요한 것은 아니다
Todo에서 Study만 참조하는 **단방향 관계**만으로도 Foreign Key 저장과 Todo API 구현은 가능합니다.
Study에서 Todo 목록을 객체 그래프로 탐색해야 할 실제 요구가 있을 때 `@OneToMany`를 추가합니다. 양방향 관계는 편리하지만 양쪽 객체 상태를 맞춰야 하고 직렬화와 조회가 복잡해질 수 있습니다.
## Cascade와 orphanRemoval
### Cascade
```java
cascade = CascadeType.ALL
```
부모 Entity에 수행한 영속성 작업을 연결된 자식에게 전파할 수 있습니다.
1. Study 삭제
2. 연결된 Todo 삭제 전파 가능
`ALL`은 저장, 수정, 삭제 등 여러 작업을 모두 전파하므로 Study와 Todo의 생명주기가 실제로 함께 움직일 때 사용해야 합니다.
### orphanRemoval
```java
orphanRemoval = true
```
부모 컬렉션에서 제거되어 관계를 잃은 자식을 삭제 대상으로 처리합니다.
1. study.todos에서 todo 제거
2. 더 이상 부모와 연결되지 않음
3. DELETE 대상
두 설정은 같지 않습니다.
- **cascade**
	- 부모에게 한 영속성 작업을 자식에게 전파
- **`orphanRemoval`**
	- 관계에서 떨어진 자식을 삭제
## Todo 생성
## CreateTodoRequest 작성
```java
@Getter
@NoArgsConstructor
public class CreateTodoRequest {

    @NotBlank(message = "Todo 내용은 필수입니다.")
    private String content;
}
```
요청:
```javascript
POST /api/v1/studies/1/todos
Content-Type: application/json
```
```json
{
  "content": "JPA 연관관계 복습"
}
```
## Todo 생성자
```java
public TodoEntity(
        StudyEntity study,
        CreateTodoRequest request
) {
    this.study = study;
    this.content = request.getContent();
    this.status = TodoStatus.PENDING;
}
```
새 Todo의 초기 상태는 항상 `PENDING`이라는 생성 규칙을 Entity에 둡니다.
- **클라이언트가 status를 임의로 전달**
	- 허용하지 않음
- **서버의 생성 규칙**
	- PENDING으로 시작
이는 단순 필드 복사보다 도메인 규칙이 포함된 생성입니다.
## TodoRepository 작성
```java
public interface TodoRepository
        extends JpaRepository<TodoEntity, Long> {

    List<TodoEntity> findAllByStudyIdOrderByIdAsc(
            Long studyId
    );

    Optional<TodoEntity> findByIdAndStudyId(
            Long todoId,
            Long studyId
    );
}
```
## Query Method 이름 해석하기
```java
findAllByStudyIdOrderByIdAsc
```
의미 단위로 나눕니다.
- **`findAll`**
	- 여러 건 조회
- **`ByStudyId`**
	- `TodoEntity.study.id`가 전달값과 같음
- **`OrderByIdAsc`**
	- Todo id 오름차순 정렬
Spring Data JPA가 메서드 이름을 분석해 쿼리를 생성합니다.
```java
findByIdAndStudyId(todoId, studyId)
```
- `id = todoId`
- `AND study.id = studyId`
이 메서드는 Todo ID만 맞는 것이 아니라 요청 URL의 Study에도 실제로 속하는지 함께 확인합니다.
## TodoService의 의존성
```java
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TodoService {

    private final TodoRepository todoRepository;
    private final StudyRepository studyRepository;
}
```
Todo를 저장하려면 대상 Study가 실제로 존재해야 합니다. 따라서 TodoService는 두 Repository를 사용합니다.
- **`StudyRepository`**
	- 부모 Study 존재 확인
- **`TodoRepository`**
	- Todo 조회와 저장
이 지점에서 Service가 단순 Repository 전달자가 아니라 여러 데이터 접근 작업을 하나의 기능 흐름으로 조합한다는 점을 확인할 수 있습니다.
## Todo 저장 흐름
```java
@Transactional
public Long save(
        Long studyId,
        CreateTodoRequest request
) {
    Optional<StudyEntity> studyOptional =
            studyRepository.findById(studyId);

    if (studyOptional.isEmpty()) {
        throw new IllegalArgumentException(
                "스터디가 존재하지 않습니다."
        );
    }

    StudyEntity study = studyOptional.get();
    TodoEntity todo = new TodoEntity(study, request);

    return todoRepository.save(todo).getId();
}
```
처리 순서:
1. studyId로 Study 조회
2. 존재하지 않으면 실패
3. Study 객체를 Todo 생성자에 전달
4. `Todo.study` 관계 설정
5. `save()`
6. tb_todos에 INSERT
7. study_id에 Study PK 저장
DB의 FK 제약이 마지막 방어선을 제공하지만, Service에서 먼저 부모 존재 여부를 확인하면 API 의미에 맞는 오류를 만들 수 있습니다.
## TodoController 생성 Endpoint
```java
@RestController
@RequestMapping("/api/v1/studies/{studyId}/todos")
@RequiredArgsConstructor
public class TodoController {

    private final TodoService todoService;

    @PostMapping
    public ResponseEntity<Void> create(
            @PathVariable Long studyId,
            @RequestBody @Valid CreateTodoRequest request
    ) {
        todoService.save(studyId, request);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .build();
    }
}
```
클래스 경로의 `{studyId}`도 각 메서드에서 `@PathVariable`로 받을 수 있습니다.
## Todo 조회
## 목록 조회
```java
public List<TodoResponse> findAll(Long studyId) {
    findStudyOrThrow(studyId);

    List<TodoEntity> todos =
            todoRepository.findAllByStudyIdOrderByIdAsc(
                    studyId
            );

    List<TodoResponse> responses = new ArrayList<>();

    for (TodoEntity todo : todos) {
        responses.add(TodoResponse.from(todo));
    }

    return responses;
}
```
부모 Study가 존재하지만 Todo가 하나도 없다면 정상 결과는 빈 배열입니다.
```json
[]
```
존재하지 않는 Study와 Todo가 없는 Study를 구분할지 여부는 API 정책입니다. 현재 샘플은 Study 존재를 먼저 확인합니다.
## 상세 조회
```java
public TodoResponse findById(
        Long studyId,
        Long todoId
) {
    TodoEntity todo = findTodoOrThrow(
            studyId,
            todoId
    );

    return TodoResponse.from(todo);
}
```
Todo ID만 조회하지 않고 Study ID까지 함께 조건에 넣습니다.
- `GET /studies/1/todos/10`
- **확인 조건**
	- Todo 10이 존재하는가?
	- Todo 10이 Study 1에 속하는가?
그렇지 않으면 다른 Study의 Todo를 잘못된 URL로 접근할 수 있습니다.
## Todo 수정·상태 변경·삭제
## 내용 수정
```java
@Transactional
public void update(
        Long studyId,
        Long todoId,
        UpdateTodoRequest request
) {
    TodoEntity todo = findTodoOrThrow(
            studyId,
            todoId
    );

    todo.update(request);
}
```
```java
public void update(UpdateTodoRequest request) {
    this.content = request.getContent();
}
```
트랜잭션 안에서 관리 중인 Entity를 변경하므로 Dirty Checking으로 UPDATE가 실행됩니다.
## 상태만 변경하기
```java
@PatchMapping("/{todoId}/status")
```
전체 Todo 표현이 아니라 `status` 한 필드만 바꾸므로 PATCH를 사용합니다.
```json
{
  "status": "DONE"
}
```
```java
public void updateStatus(TodoStatus status) {
    this.status = status;
}
```
잘못된 enum 문자열이 들어오면 JSON 역직렬화 단계에서 실패할 수 있습니다. Chapter 04에서 이런 입력 오류도 공통 응답으로 다룰 수 있습니다.
## 삭제
```java
@Transactional
public void delete(
        Long studyId,
        Long todoId
) {
    TodoEntity todo = findTodoOrThrow(
            studyId,
            todoId
    );

    todoRepository.delete(todo);
}
```
먼저 Study와 Todo의 관계를 확인한 뒤 실제 Entity를 삭제합니다.
## 반복되는 조회 로직 정리
## `findStudyOrThrow`
상세 조회, 생성, 목록 조회 등에서 같은 존재 확인 코드가 반복된 뒤 helper로 분리합니다.
```java
private StudyEntity findStudyOrThrow(Long studyId) {
    Optional<StudyEntity> studyOptional =
            studyRepository.findById(studyId);

    if (studyOptional.isEmpty()) {
        throw new IllegalArgumentException(
                "스터디가 존재하지 않습니다."
        );
    }

    return studyOptional.get();
}
```
## `findTodoOrThrow`
```java
private TodoEntity findTodoOrThrow(
        Long studyId,
        Long todoId
) {
    findStudyOrThrow(studyId);

    Optional<TodoEntity> todoOptional =
            todoRepository.findByIdAndStudyId(
                    todoId,
                    studyId
            );

    if (todoOptional.isEmpty()) {
        throw new IllegalArgumentException(
                "Todo가 존재하지 않습니다."
        );
    }

    return todoOptional.get();
}
```
이름에 동작과 실패 조건이 드러납니다.
- **`findStudyOrThrow`**
	- 찾고, 없으면 예외
- **`resolveStudy`**
	- 무엇을 해결하는지 모호함
helper는 줄 수를 줄이기 위해 미리 만드는 것이 아니라, 같은 의미의 로직이 실제로 반복된 뒤 추출합니다.
## 전체 요청 흐름
### Todo 생성
1. `POST /studies/1/todos`
2. JSON을 CreateTodoRequest로 변환
3. Validation
4. Study 조회
5. `TodoEntity(study, request)`
6. Todo 저장
7. `study_id = 1 INSERT`
8. `201 Created`
### 상태 변경
1. `PATCH /studies/1/todos/10/status`
2. studyId와 todoId 확인
3. Todo 조회
4. enum 상태 변경
5. Dirty Checking
6. UPDATE
7. `204 No Content`
## 직접 확인하기
### 존재하지 않는 Study에 Todo 생성
```javascript
POST /api/v1/studies/999999/todos
```
Service 검증과 DB FK 중 어느 단계에서 실패하는지 확인합니다.
### 다른 Study의 Todo 접근
Todo 10이 Study 1에 속한다고 가정합니다.
```javascript
GET /api/v1/studies/2/todos/10
```
`findById(todoId)`만 사용할 때와 `findByIdAndStudyId()`를 사용할 때 결과를 비교합니다.
### `mappedBy`에 컬럼명 작성
```java
mappedBy = "study_id"
```
애플리케이션 시작 오류를 확인한 뒤 Java 필드명 `study`로 되돌립니다.
### LAZY SQL 확인
Todo만 조회할 때와 `todo.getStudy().getTitle()`에 접근할 때 SQL 로그를 비교합니다.
### Enum ORDINAL 위험 확인
테스트 DB에서 enum 순서를 바꿨을 때 숫자 저장 데이터의 의미가 어떻게 달라질 수 있는지 분석합니다. 실습 후 `STRING`으로 되돌립니다.
### Study 삭제와 Cascade
연결된 Todo가 있는 Study를 삭제하고 실행되는 DELETE SQL과 DB 결과를 확인합니다. `cascade = ALL`, `orphanRemoval`, DB FK의 삭제 정책이 각각 어떤 역할을 하는지 구분합니다.
## 학습 확인
- Study와 Todo 테이블의 PK/FK를 직접 그릴 수 있습니다.
- `@ManyToOne`과 `@OneToMany`를 DB 관계 방향으로 설명할 수 있습니다.
- 연관관계의 주인이 FK 관리 주체라는 사실을 설명할 수 있습니다.
- `mappedBy`에 Java 필드명을 쓰는 이유를 설명할 수 있습니다.
- LAZY, cascade, orphanRemoval을 같은 개념으로 혼동하지 않습니다.
- Query Method 이름을 조건과 정렬로 분해할 수 있습니다.
- `studyId`와 `todoId`를 함께 조회해야 하는 이유를 설명할 수 있습니다.
## 다음 챕터
현재는 존재하지 않는 Study와 Todo에 `IllegalArgumentException`을 사용하고, Controller마다 서로 다른 형식으로 응답합니다. Chapter 04에서는 Java 제네릭과 예외 상속을 바탕으로 공통 성공 응답, 도메인 예외와 전역 예외 처리를 만듭니다.
## 공식 참고 문서
- [Jakarta Persistence ManyToOne](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/manytoone)
- [Jakarta Persistence OneToMany](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/onetomany)
- [Jakarta Persistence JoinColumn](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/joincolumn)
- [Jakarta Persistence Enumerated](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/enumerated)
- [Spring Data Query Methods](https://docs.spring.io/spring-data/commons/reference/repositories/query-methods.html)
<page url="https://app.notion.com/p/3a26e559a6508110aa08db06cbff0987">DB 관계와 JPA 연관관계</page>
