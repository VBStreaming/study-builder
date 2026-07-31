<!-- notion-page-id: 3a26e559a6508110aa08db06cbff0987 -->
<!-- source-title: 🔗 DB 관계와 JPA 연관관계 -->
Chapter 03에서는 `@ManyToOne`, `@OneToMany` 같은 처음 보는 애너테이션이 등장합니다. DB의 관계를 이해하지 않은 상태에서 이 코드부터 외우면 어느 쪽에 무엇을 붙여야 하는지 계속 헷갈릴 수 있습니다.
먼저 Study 한 개에 Todo 여러 개가 들어가는 상황을 테이블로 표현해봅시다. Todo 테이블의 `study_id`가 무엇을 가리키는지 이해한 뒤 같은 관계를 Java Entity로 옮깁니다.
먼저 DB의 Foreign Key를 이해하고, 같은 관계를 Study 기준의 `1:N`과 Todo 기준의 `N:1`로 읽습니다. 그다음 `TodoEntity`에서 Study를 참조하도록 `@ManyToOne`과 `@JoinColumn`을 적용하고, 실제 기능에서 필요할 때 `StudyEntity`에 `@OneToMany`를 추가합니다.
애너테이션 자체보다 <span color="red">**외래 키가 어느 테이블에 존재하는가**</span>를 먼저 확인하는 것이 중요합니다.
## 학습 목표
다음 질문에 답할 수 있어야 합니다.
> Todo 테이블에 `study_id`가 필요한 이유는 무엇이며, 왜 `TodoEntity.study`에 `@ManyToOne`과 `@JoinColumn`을 작성하는가?
## 1. 데이터 사이의 관계
Study 한 개에는 Todo가 여러 개 들어갈 수 있습니다.
예를 들어 Study 한 개에 Todo 1, Todo 2, Todo 3이 모두 속할 수 있습니다.
이 관계를 1:N 관계라고 부릅니다.
<table header-row="true">
<tr>
<td>관계를 읽는 기준</td>
<td>관계 이름</td>
</tr>
<tr>
<td>Study 한 개에서 여러 Todo를 바라봄</td>
<td>`OneToMany`, 1:N</td>
</tr>
<tr>
<td>여러 Todo에서 Study 한 개를 바라봄</td>
<td>`ManyToOne`, N:1</td>
</tr>
</table>
같은 관계를 어느 방향에서 읽는지에 따라 이름이 달라집니다.
## 2. 두 테이블로 저장하기
Study와 Todo를 각각 테이블로 저장합니다.
<table>
<tr>
<td>id</td>
<td>title</td>
<td></td>
</tr>
<tr>
<td>---:</td>
<td>---</td>
<td></td>
</tr>
<tr>
<td>1</td>
<td>Spring 스터디</td>
<td></td>
</tr>
<tr>
<td>id</td>
<td>study_id</td>
<td>content</td>
</tr>
<tr>
<td>---:</td>
<td>---:</td>
<td>---</td>
</tr>
<tr>
<td>10</td>
<td>1</td>
<td>Entity 작성</td>
</tr>
<tr>
<td>11</td>
<td>1</td>
<td>Repository 작성</td>
</tr>
</table>
`tb_todos.study_id = 1`은 이 Todo가 `tb_studies.id = 1`인 Study에 속한다는 뜻입니다.
## 3. Foreign Key
Foreign Key, 외래 키는 다른 테이블의 행을 참조하는 컬럼입니다.
`tb_todos.study_id`는 `tb_studies.id`를 참조합니다.
외래 키 제약 조건을 사용하면 존재하지 않는 Study ID를 참조하는 Todo가 저장되지 않도록 데이터의 일관성을 지킬 수 있습니다.
<table header-row="true">
<tr>
<td>전달한 `study_id`</td>
<td>결과</td>
</tr>
<tr>
<td>실제 존재하는 `1`</td>
<td>Todo를 저장할 수 있습니다.</td>
</tr>
<tr>
<td>존재하지 않는 `999`</td>
<td>Foreign Key 제약 조건을 위반합니다.</td>
</tr>
</table>
## 4. Todo에서 Study를 표현하기
```java
@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "study_id", nullable = false)
private StudyEntity study;
```
### `@ManyToOne`
여러 Todo가 하나의 Study를 참조한다는 관계를 표현합니다.
`@ManyToOne`은 여러 Todo가 Study 한 개를 참조하는 관계를 표현합니다.
### `@JoinColumn`
관계를 저장할 외래 키 컬럼을 지정합니다.
```java
@JoinColumn(name = "study_id")
```
Java의 `TodoEntity.study` 필드는 DB의 `tb_todos.study_id` 컬럼과 연결됩니다.
`nullable = false`는 Study가 없는 Todo를 저장하지 않겠다는 뜻입니다.
## 5. 연관관계의 주인
JPA에서 양방향 관계에는 DB 관계 변경을 실제로 반영하는 쪽이 필요합니다. 이를 연관관계의 주인이라고 부릅니다.
Study-Todo 관계에서는 외래 키 `study_id`가 Todo 테이블에 있습니다.
외래 키가 `tb_todos.study_id`에 존재하므로 이 값을 관리하는 `TodoEntity.study`가 관계를 저장하는 쪽입니다.
Todo 쪽이 연관관계의 주인입니다.
```java
@ManyToOne
@JoinColumn(name = "study_id")
private StudyEntity study;
```
## 6. Study에서 Todo 목록 보기
```java
@OneToMany(
        mappedBy = "study",
        cascade = CascadeType.ALL,
        orphanRemoval = true
)
private List<TodoEntity> todos = new ArrayList<>();
```
### `@OneToMany`
Study 한 개에 Todo 여러 개가 연결된다는 방향을 표현합니다.
`@OneToMany`는 Study 한 개에서 연결된 Todo 여러 개를 바라보는 방향을 표현합니다.
### `mappedBy = "study"`
TodoEntity 안에서 관계를 소유하는 필드 이름이 `study`라는 뜻입니다.
```java
private StudyEntity study;
```
`mappedBy`에는 DB 컬럼명인 `study_id`가 아니라 **Java 필드명 ****`study`**를 작성합니다.
Study 쪽은 외래 키를 직접 관리하지 않는 반대편입니다.
## 7. 단방향과 양방향
Todo에서 Study만 참조해도 DB 관계는 저장할 수 있습니다.
Todo에서 Study만 참조하는 형태를 단방향 관계라고 합니다.
Study에서도 Todo 목록에 접근하고 싶다면 양방향으로 구성할 수 있습니다.
Study에서도 Todo 목록을 참조하게 만들면 양쪽 객체가 서로를 탐색할 수 있는 양방향 관계가 됩니다.
양방향 관계가 항상 필요한 것은 아닙니다. 두 방향 모두 실제 기능에서 필요할 때만 추가합니다. 관계가 많아질수록 객체 상태를 양쪽에서 맞춰야 하고 조회 동작도 복잡해질 수 있습니다.
## 8. `FetchType.LAZY`
```java
@ManyToOne(fetch = FetchType.LAZY)
```
LAZY는 Todo를 조회할 때 연관된 Study 데이터를 즉시 모두 가져오기보다, 실제로 Study가 필요할 때 조회하도록 요청하는 방식입니다.
입문 단계에서는 다음처럼 이해하면 됩니다.
LAZY 관계에서는 우선 Todo만 조회하고, 이후 `todo.getStudy()`의 실제 정보가 필요해지는 시점에 Study 조회가 추가될 수 있습니다.
LAZY는 JPA 구현체에 대한 힌트이며 실제 SQL은 영속성 컨텍스트와 조회 방식에 따라 달라질 수 있습니다. N+1과 Fetch Join은 뒤에서 별도 주제로 다룹니다.
## 9. Cascade
```java
cascade = CascadeType.ALL
```
부모 Entity에 수행한 영속성 작업을 연결된 자식 Entity에도 전파하는 설정입니다.
예를 들어 Study 삭제가 Todo 삭제로 이어질 수 있습니다.
하지만 `ALL`은 저장·수정·삭제 등 여러 작업을 모두 전파하므로 관계의 생명주기가 정말 함께 움직일 때만 사용해야 합니다.
## 10. `orphanRemoval`
```java
orphanRemoval = true
```
부모의 컬렉션에서 제거되어 더 이상 부모와 연결되지 않은 자식 Entity를 삭제 대상으로 처리합니다.
```java
study.getTodos().remove(todo);
```
입문 단계에서는 다음처럼 구분합니다.
<table header-row="true">
<tr>
<td>설정</td>
<td>역할</td>
</tr>
<tr>
<td>`cascade`</td>
<td>부모에게 수행한 영속성 작업을 자식에게 전파합니다.</td>
</tr>
<tr>
<td>`orphanRemoval`</td>
<td>부모와의 관계에서 떨어진 자식을 삭제 대상으로 처리합니다.</td>
</tr>
</table>
## 11. 연관관계 편의 메서드
양방향 관계에서는 두 객체의 Java 상태도 함께 맞추는 편이 안전합니다.
```java
public void addTodo(TodoEntity todo) {
    todos.add(todo);
    todo.assignStudy(this);
}
```
현재 샘플이 생성자에서 Study를 전달하는 단순한 구조라면 처음부터 복잡한 편의 메서드를 추가하지 않아도 됩니다. 양쪽 상태가 실제로 어긋나는 문제가 발생할 때 도입합니다.
## 12. Enum 저장
Todo 상태는 정해진 값 중 하나입니다.
```java
public enum TodoStatus {
    PENDING,
    DONE
}
```
```java
@Enumerated(EnumType.STRING)
private TodoStatus status;
```
`EnumType.STRING`은 DB에 `PENDING`, `DONE` 같은 이름을 저장합니다.
`ORDINAL`은 선언 순서인 0, 1처럼 저장하기 때문에 enum 순서를 바꾸면 기존 데이터의 의미가 달라질 위험이 있습니다. 교육자료에서는 `STRING`을 사용합니다.
## 13. Query Method
```java
List<TodoEntity> findAllByStudyIdOrderByIdAsc(Long studyId);
```
Spring Data는 메서드 이름을 분석해 Query를 만들 수 있습니다.
`findAllByStudyIdOrderByIdAsc`는 `findAll`에서 여러 건 조회, `ByStudyId`에서 Study ID 조건 적용, `OrderByIdAsc`에서 ID 오름차순 정렬이라는 의미로 나누어 읽습니다.
처음에는 이름을 길게 외우지 말고 오른쪽에서 의미 단위로 나누어 읽습니다.
## 14. 직접 실습 순서
1. Study와 Todo 테이블 구조를 종이에 그립니다.
2. `tb_todos.study_id`가 어떤 값을 참조하는지 화살표로 표시합니다.
3. TodoEntity에 `@ManyToOne`과 `@JoinColumn`을 작성합니다.
4. 애플리케이션을 실행해 생성된 외래 키 컬럼을 확인합니다.
5. 존재하는 Study에 Todo를 저장합니다.
6. 존재하지 않는 Study ID로 Todo 생성을 시도합니다.
7. 필요할 때만 StudyEntity에 `@OneToMany(mappedBy = "study")`를 추가합니다.
8. SQL 로그로 Todo 조회와 Study 접근 시점을 비교합니다.
## 이 단계에서 알아야 하는 범위
### 반드시 이해
- 1:N과 N:1은 같은 관계를 반대 방향에서 읽은 것
- PK와 FK의 차이
- 외래 키가 있는 Todo 쪽이 관계를 저장하는 쪽이라는 점
- `@ManyToOne`, `@JoinColumn`, `@OneToMany`, `mappedBy`
- `mappedBy`에는 Java 필드명을 작성한다는 점
- `EnumType.STRING`
### 코드에서 확인
- LAZY 조회 시점
- cascade와 orphanRemoval
- Query Method 이름 해석
### 나중에 학습
- N+1 문제와 Fetch Join
- EntityGraph
- 복합 연관관계
- 연관관계 변경 감지 세부 동작
- 고아 객체 삭제의 모든 제약 조건
## 공식 참고 문서
- [MySQL Foreign Keys](https://dev.mysql.com/doc/refman/8.4/en/example-foreign-keys.html)
- [Jakarta Persistence ManyToOne](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/manytoone)
- [Jakarta Persistence OneToMany](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/onetomany)
- [Jakarta Persistence Enumerated](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/enumerated)
- [Spring Data Query Methods](https://docs.spring.io/spring-data/commons/reference/repositories/query-methods.html)
