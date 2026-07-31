<!-- notion-page-id: 3a26e559a650814b952af54630ddb03a -->
<!-- source-title: 🗄️ 관계형 DB와 JPA 첫걸음 -->
Spring Boot 프로젝트를 만들면서 `Spring Data JPA`와 MySQL Driver를 추가했습니다. 하지만 DB가 무엇인지 모르는 상태에서 `@Entity`, `@Id`, `JpaRepository`부터 사용하면 애너테이션을 붙였더니 데이터가 저장된다고만 이해하기 쉽습니다.
먼저 Java 객체의 값이 어디에 저장되는지부터 생각해봅시다. 서버를 끄면 메모리에 있던 객체는 사라지지만 사용자가 만든 스터디는 다음 실행에서도 남아 있어야 합니다. 이를 위해 Database에 데이터를 저장합니다.
이번 내용에서는 테이블, 행, 열, Primary Key를 먼저 확인하고, 그 구조가 `StudyEntity`와 어떻게 연결되는지 알아봅니다. 그다음 JPA, Hibernate, Spring Data JPA의 차이를 구분해봅시다.
```plain text
Java 객체
→ JPA API
→ Hibernate가 SQL 생성
→ MySQL에 데이터 저장
```
현재는 복잡한 쿼리 최적화보다 **객체와 테이블이 어떻게 연결되는가**를 이해하는 것이 우선입니다.
## 학습 목표
다음 두 구조가 어떻게 연결되는지 설명할 수 있어야 합니다.
```java
@Entity
@Table(name = "tb_studies")
public class StudyEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String title;
}
```
```plain text
tb_studies
+----+----------------------+
| id | title                |
+----+----------------------+
|  1 | Spring Boot 스터디   |
+----+----------------------+
```
## 1. 데이터베이스가 필요한 이유
애플리케이션의 Java 객체는 서버가 종료되면 메모리에서 사라집니다. Study, Todo, User를 서버 재시작 후에도 유지하려면 데이터를 영구적으로 저장할 공간이 필요합니다.
<table header-row="true">
<tr>
<td>저장 위치</td>
<td>특징</td>
</tr>
<tr>
<td>Java 메모리</td>
<td>실행 중 객체를 사용하며 서버가 종료되면 사라질 수 있습니다.</td>
</tr>
<tr>
<td>Database</td>
<td>데이터를 영구 저장해 서버를 다시 실행한 뒤에도 조회할 수 있습니다.</td>
</tr>
</table>
## 2. 관계형 데이터베이스
관계형 데이터베이스는 데이터를 테이블 형태로 저장합니다.
### 테이블
같은 종류의 데이터를 모아 두는 구조입니다.
```plain text
tb_studies
```
### 행, Row
실제 데이터 한 건입니다.
```plain text
1 | Spring Boot 스터디 | 매주 월요일 진행
```
### 열, Column
각 데이터가 가진 속성입니다.
```plain text
id | title | content
```
## 3. Study 테이블 예시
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
<tr>
<td>2</td>
<td>알고리즘 스터디</td>
<td>매주 수요일 진행</td>
</tr>
</table>
각 행은 Study 한 개이고 각 열은 Study가 가진 값입니다.
## 4. Primary Key
Primary Key, 기본 키는 테이블의 각 행을 고유하게 구분하는 값입니다.
StudyMate에서는 `id`를 기본 키로 사용합니다.
```plain text
id = 1
→ 첫 번째 Study를 고유하게 식별
```
기본 키는 중복되지 않아야 하고 비어 있으면 안 됩니다. MySQL은 숫자 ID를 자동 증가시키는 방식을 사용할 수 있습니다.
## 5. SQL과 CRUD
데이터베이스에 작업을 요청하는 언어를 SQL이라고 합니다.
```sql
SELECT * FROM tb_studies;
```
```sql
INSERT INTO tb_studies(title, content)
VALUES ('Spring Boot 스터디', '매주 월요일 진행');
```
```sql
UPDATE tb_studies
SET title = 'Spring 심화 스터디'
WHERE id = 1;
```
```sql
DELETE FROM tb_studies
WHERE id = 1;
```
애플리케이션 CRUD와 SQL은 다음처럼 연결됩니다.
<table header-row="true">
<tr>
<td>애플리케이션 작업</td>
<td>SQL</td>
</tr>
<tr>
<td>Create</td>
<td>`INSERT`</td>
</tr>
<tr>
<td>Read</td>
<td>`SELECT`</td>
</tr>
<tr>
<td>Update</td>
<td>`UPDATE`</td>
</tr>
<tr>
<td>Delete</td>
<td>`DELETE`</td>
</tr>
</table>
## 6. ORM, JPA와 구현체
Java에서는 객체를 사용하고 관계형 DB에서는 테이블을 사용합니다. 따라서 객체 필드와 테이블 컬럼을 연결하고, 객체에 대한 작업을 SQL로 바꾸는 계층이 필요합니다.
ORM은 `StudyEntity.id`를 `tb_studies.id`와, `StudyEntity.title`을 `tb_studies.title`과 연결하는 것처럼 객체 필드와 테이블 컬럼을 매핑합니다.
ORM은 Object-Relational Mapping의 약자로, 객체와 관계형 데이터베이스 사이를 매핑하는 방식입니다.
### JPA는 하나의 Interface가 아니라 표준 명세다
입문 설명에서 JPA를 “Interface”라고 부르는 경우가 있지만, 정확히 말하면 JPA의 현재 공식 명칭인 **Jakarta Persistence는 Java ORM이 따라야 할 API와 동작 규칙을 정의한 표준 명세**입니다.
JPA 명세에는 다음이 포함됩니다.
JPA 명세에는 매핑 애너테이션, `EntityManager` 같은 API, Entity 생명주기와 영속성 컨텍스트 규칙, JPQL, 트랜잭션과 flush에 관한 동작 규칙이 포함됩니다.
즉, 다음 두 문장을 구분해야 합니다.
JPA를 하나의 Interface라고 부르는 것은 부정확합니다. JPA는 ORM 표준 명세이며, 그 API 안에 `EntityManager`와 같은 여러 Interface가 존재합니다.
### 핵심 Interface: EntityManager
JPA가 정의한 대표적인 Interface가 `EntityManager`입니다.
```java
public interface EntityManager {

    void persist(Object entity);

    <T> T find(
            Class<T> entityClass,
            Object primaryKey
    );

    <T> T merge(T entity);

    void remove(Object entity);

    void flush();
}
```
위 코드는 개념을 보기 위해 핵심 메서드만 줄여 쓴 형태입니다. `EntityManager`는 다음 기능의 약속을 정의합니다.
<table header-row="true">
<tr>
<td>메서드</td>
<td>기본 역할</td>
</tr>
<tr>
<td>`persist`</td>
<td>새 Entity를 영속 상태로 만듭니다.</td>
</tr>
<tr>
<td>`find`</td>
<td>기본 키로 Entity를 찾습니다.</td>
</tr>
<tr>
<td>`merge`</td>
<td>전달받은 상태를 관리되는 Entity에 병합합니다.</td>
</tr>
<tr>
<td>`remove`</td>
<td>Entity를 삭제 대상으로 만듭니다.</td>
</tr>
<tr>
<td>`flush`</td>
<td>영속성 컨텍스트의 변경을 DB와 동기화합니다.</td>
</tr>
</table>
하지만 Interface에는 실제 SQL 생성과 DB 통신 로직이 완성되어 있지 않습니다. 실제 구현체가 필요합니다.
### StudyMate에서 사용하는 JPA 구현체: Hibernate ORM
StudyMate는 `spring-boot-starter-data-jpa`를 사용합니다. Spring Boot의 일반적인 Starter 구성에는 다음 핵심 요소가 포함됩니다.
```plain text
Hibernate ORM
→ JPA 구현체

Spring Data JPA
→ Repository 개발 편의 기능

Spring ORM
→ Spring과 ORM 기술의 통합 지원
```
Hibernate는 JPA가 정의한 `EntityManager`, 매핑 애너테이션과 동작 규칙을 실제로 구현합니다.
우리 코드가 JPA 표준 API를 호출하면 Hibernate 구현 코드가 실행됩니다. Hibernate는 SQL을 생성하고 JDBC Driver를 통해 MySQL과 통신합니다.
예를 들어 JPA API 기준으로 다음 동작을 요청하면,
```java
entityManager.find(StudyEntity.class, 1L);
```
StudyMate에서는 Hibernate가 이를 실제 DB 조회로 처리합니다.
```plain text
EntityManager.find(...)
→ Hibernate가 Entity 매핑 정보 확인
→ SQL 생성
→ JDBC로 MySQL에 전달
→ 조회 결과를 StudyEntity로 구성
```
### 구현체를 분리하는 이유
우리 코드가 Hibernate 전용 클래스보다 JPA 표준 API를 기준으로 작성되면, 사용하는 쪽은 구체적인 내부 구현보다 약속에 의존할 수 있습니다.
```plain text
사용하는 코드
→ EntityManager Interface의 기능을 사용

실제 동작
→ Hibernate가 구현
```
다른 JPA Provider로 교체하는 것이 항상 설정 하나로 끝나는 것은 아닙니다. 구현체별 설정과 동작 차이가 있을 수 있습니다. 하지만 표준 API를 기준으로 코드를 작성하면 특정 구현체에 직접 묶이는 범위를 줄일 수 있습니다.
### Hibernate의 자체 API도 있다
Hibernate는 JPA 구현체인 동시에 JPA 표준보다 더 많은 자체 기능도 제공합니다.
```plain text
JPA 표준 API
→ EntityManager

Hibernate 자체 API
→ Session 등
```
Hibernate의 `Session`은 JPA `EntityManager`와 가까운 역할을 하지만 Hibernate 전용 API입니다. 입문 과정에서는 먼저 JPA 표준 API와 Spring Data JPA를 사용하고, 구현체 전용 기능이 실제로 필요할 때 구분해 학습합니다.
### 현재 구현체를 Gradle에서 확인하기
의존성 트리에서 Hibernate가 포함되어 있는지 확인합니다.
```bash
./gradlew dependencyInsight \
  --dependency hibernate-core \
  --configuration runtimeClasspath
```
또는 전체 Runtime 의존성을 확인할 수 있습니다.
```bash
./gradlew dependencies \
  --configuration runtimeClasspath
```
이 실험으로 다음 연결을 확인합니다.
```plain text
build.gradle에 Spring Data JPA Starter 추가
→ 전이 의존성으로 Hibernate ORM 포함
→ 실행 시 Hibernate가 JPA Provider로 동작
```
### 세 개념을 한 문장으로 구분하기
<table header-row="true">
<tr>
<td>기술</td>
<td>역할</td>
</tr>
<tr>
<td>JPA, Jakarta Persistence</td>
<td>ORM의 표준 명세와 API를 정의합니다.</td>
</tr>
<tr>
<td>Hibernate ORM</td>
<td>JPA 표준을 실제로 실행하는 구현체이자 Provider입니다.</td>
</tr>
<tr>
<td>Spring Data JPA</td>
<td>JPA를 기반으로 Repository 작성을 편리하게 해 주는 Spring 프로젝트입니다.</td>
</tr>
</table>
이 세 가지는 서로 대체 관계가 아닙니다. StudyMate에서는 세 계층이 함께 동작합니다.
## 7. `@Entity`
```java
@Entity
public class StudyEntity {
}
```
`@Entity`는 이 클래스가 JPA가 관리하는 Entity임을 나타냅니다. Entity의 필드들은 기본적으로 테이블 컬럼과 연결될 수 있습니다.
## 8. `@Table`
```java
@Table(name = "tb_studies")
```
Entity가 연결될 테이블 이름을 지정합니다.
```plain text
StudyEntity
↔ tb_studies
```
`@Entity(name = "tb_studies")`의 `name`은 JPQL에서 사용하는 Entity 이름이고 실제 테이블명을 명확하게 지정하려면 `@Table(name = "tb_studies")`를 사용하는 편이 이해하기 쉽습니다.
## 9. `@Id`
```java
@Id
private Long id;
```
`@Id`는 Entity의 기본 키 필드를 표시합니다. 모든 Entity는 기본 키를 가져야 합니다.
## 10. `@GeneratedValue`
```java
@GeneratedValue(strategy = GenerationType.IDENTITY)
```
새 행을 저장할 때 기본 키 값을 생성하는 전략을 지정합니다. `IDENTITY`는 데이터베이스의 자동 증가 기능을 사용하는 방식으로 이해하면 됩니다.
```plain text
저장 전 Java 객체
id = null

INSERT 실행 후
id = 1
```
## 11. `@Column`
```java
@Column(nullable = false, length = 100)
private String title;
```
- `nullable = false`: DB에서 `NULL`을 허용하지 않음
- `length = 100`: 문자열 컬럼 길이 설정에 사용
- `name`: Java 필드와 다른 컬럼명을 사용할 때 지정
`columnDefinition`은 DB에 종속적인 SQL 조각을 지정할 수 있지만 이식성이 떨어질 수 있으므로 꼭 필요할 때만 사용합니다.
## 12. Entity 기본 생성자
JPA Entity는 JPA 구현체가 객체를 만들 수 있도록 `public` 또는 `protected` 기본 생성자를 가져야 합니다.
```java
@NoArgsConstructor(access = AccessLevel.PROTECTED)
```
이 애너테이션은 Lombok이 다음 생성자를 만들게 합니다.
```java
protected StudyEntity() {
}
```
## 13. Repository Interface와 실제 구현 객체
Repository는 데이터베이스 접근 역할을 담당합니다.
```java
public interface StudyRepository
        extends JpaRepository<StudyEntity, Long> {
}
```
여기에는 Interface 개념이 두 단계로 등장합니다.
```plain text
StudyRepository
→ 우리가 선언한 도메인 Repository Interface

JpaRepository
→ Spring Data JPA가 제공하는 Repository Interface
```
### Interface 상속
Interface는 다른 Interface를 `extends`할 수 있습니다.
```java
public interface StudyRepository
        extends JpaRepository<StudyEntity, Long> {
}
```
따라서 `StudyRepository`는 자신에게 메서드가 직접 적혀 있지 않아도 상위 Interface가 정의한 기능 계약을 물려받습니다.
```plain text
JpaRepository가 제공하는 계약
→ save, findById, findAll, delete 등

StudyRepository
→ 위 계약을 StudyEntity와 Long 타입으로 사용
```
제네릭 타입은 다음처럼 읽습니다.
```plain text
StudyEntity
→ 이 Repository가 관리할 Entity

Long
→ StudyEntity의 ID 타입
```
### `JpaRepository`는 JPA 표준 Interface가 아니다
이름에 JPA가 들어가지만 `JpaRepository`는 Jakarta Persistence 표준에 포함된 Interface가 아닙니다. **Spring Data JPA가 제공하는 Interface**입니다.
```plain text
Jakarta Persistence 표준 Interface
→ EntityManager

Spring Data JPA Interface
→ JpaRepository
```
이 구분을 해야 JPA, Hibernate와 Spring Data JPA의 역할이 섞이지 않습니다.
### 구현 클래스를 작성하지 않았는데 왜 사용할 수 있는가
Spring Data JPA는 애플리케이션 시작 시 Repository Interface를 분석하고 Proxy 객체를 만듭니다.
```plain text
StudyRepository Interface 발견
→ Spring Data JPA Repository Factory 동작
→ StudyRepository 타입의 Proxy 생성
→ Spring Bean으로 등록
→ StudyService 생성자에 주입
```
주입되는 객체는 개발자가 작성한 `StudyRepositoryImpl` 클래스가 아닙니다. Spring Data JPA가 런타임에 만든 Proxy입니다.
기본 CRUD 메서드의 실제 처리는 일반적으로 Spring Data JPA의 기본 구현 클래스인 `SimpleJpaRepository`에 위임됩니다.
```plain text
StudyService
→ StudyRepository Proxy
→ SimpleJpaRepository
→ JPA EntityManager
→ Hibernate
→ JDBC
→ MySQL
```
### `save()` 내부의 연결
Spring Data JPA의 `save()`는 Entity가 새로운지 판단한 뒤 JPA `EntityManager`를 사용합니다.
```plain text
새 Entity
→ EntityManager.persist(...)

기존 Entity 또는 분리된 상태
→ EntityManager.merge(...)
```
따라서 다음 코드는 한 계층에서 바로 DB로 가는 것이 아닙니다.
```java
studyRepository.save(study);
```
```plain text
JpaRepository.save()
→ SimpleJpaRepository
→ EntityManager.persist() 또는 merge()
→ Hibernate 구현
→ SQL
→ MySQL
```
### Query Method는 누가 구현하는가
나중에 다음 메서드를 추가할 수 있습니다.
```java
Optional<UserEntity> findByEmail(String email);
```
우리는 메서드 이름과 반환 타입만 Interface에 선언합니다. Spring Data JPA가 이름을 분석하고 쿼리 실행 로직을 구성합니다.
```plain text
findByEmail
→ find
→ 조건: email
→ 조회 쿼리 생성과 실행
```
기본 CRUD는 `SimpleJpaRepository`가 제공하고, 이름 기반 Query Method는 Spring Data의 Query 생성 기능이 처리한다고 구분하면 됩니다.
### 런타임 객체 확인 실험
학습 목적으로 Service에서 실제 주입 객체의 클래스 이름을 잠시 출력할 수 있습니다.
```java
System.out.println(
        studyRepository.getClass().getName()
);
```
환경과 Spring 버전에 따라 이름은 달라질 수 있지만 Proxy 형태의 클래스가 표시될 수 있습니다.
```plain text
핵심 확인
→ StudyRepository라는 구현 클래스를 직접 만들지 않았음
→ 런타임에 Spring Data JPA가 객체를 만들어 주입함
```
출력된 내부 클래스 이름 자체를 외우지는 않습니다. Proxy가 Interface 호출을 받아 실제 Repository 처리로 연결한다는 구조만 이해합니다.
### 기본 제공 메서드
<table header-row="true">
<tr>
<td>메서드</td>
<td>작업</td>
</tr>
<tr>
<td>`save(entity)`</td>
<td>새 Entity 저장 또는 기존 Entity 상태 병합</td>
</tr>
<tr>
<td>`findById(id)`</td>
<td>기본 키로 한 건 조회</td>
</tr>
<tr>
<td>`findAll()`</td>
<td>전체 조회</td>
</tr>
<tr>
<td>`delete(entity)`</td>
<td>Entity 삭제</td>
</tr>
<tr>
<td>`existsById(id)`</td>
<td>ID 존재 여부 확인</td>
</tr>
</table>
### 전체 계층 정리
```plain text
StudyRepository
→ 우리 도메인의 Interface

JpaRepository
→ Spring Data JPA의 Interface

Repository Proxy
→ Spring Data JPA가 런타임에 생성

SimpleJpaRepository
→ 기본 CRUD 로직

EntityManager
→ JPA 표준 Interface

Hibernate
→ JPA 구현체

MySQL Driver
→ JDBC를 통해 실제 DB와 통신
```
이 계층을 설명할 수 있으면 Interface가 단순한 문법이 아니라 기술 사이의 경계를 만드는 도구라는 점을 이해한 것입니다.
## 14. 직접 실습
1. MySQL에서 `studymate` 데이터베이스를 준비합니다.
2. Study Entity를 직접 작성합니다.
3. 애플리케이션을 실행해 생성된 테이블을 확인합니다.
4. DB 도구에서 `tb_studies`의 컬럼을 확인합니다.
5. SQL로 샘플 데이터를 한 행 입력합니다.
6. Chapter 01에서 Repository 조회 API로 같은 데이터를 가져옵니다.
## 이 단계에서 알아야 하는 범위
### 반드시 이해
- 테이블, 행, 열
- Primary Key
- Entity와 테이블의 대응 관계
- `@Entity`, `@Table`, `@Id`, `@GeneratedValue`, `@Column`
- JPA가 하나의 Interface가 아니라 표준 명세이며, 그 안에 `EntityManager` 같은 Interface가 있다는 점
- Hibernate가 StudyMate에서 사용하는 JPA 구현체라는 점
- Spring Data JPA와 JPA가 같은 것이 아니라는 점
- `JpaRepository`가 Spring Data JPA의 Interface라는 점
- Repository Proxy, `SimpleJpaRepository`, `EntityManager`, Hibernate의 호출 순서
- `JpaRepository<Entity, IdType>` 읽는 법
### 나중에 학습
- 영속성 컨텍스트 상태 전이
- 1차 캐시
- Flush의 정확한 시점
- SQL 실행 계획과 인덱스
- 복합 키와 상속 매핑
## 공식 참고 문서
- [Jakarta Persistence Entity](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/entity)
- [Jakarta Persistence Id](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/id)
- [Jakarta Persistence GeneratedValue](https://jakarta.ee/specifications/persistence/3.0/apidocs/jakarta.persistence/jakarta/persistence/generatedvalue)
- [Jakarta Persistence Table](https://jakarta.ee/specifications/persistence/4.0/apidocs/jakarta.persistence/jakarta/persistence/table)
- [Jakarta Persistence EntityManager Interface](https://jakarta.ee/specifications/persistence/3.2/apidocs/jakarta.persistence/jakarta/persistence/entitymanager)
- [Hibernate와 Jakarta Persistence](https://docs.hibernate.org/orm/current/introduction/html_single/#preface-jpa)
- [Spring Boot JPA와 Spring Data JPA](https://docs.spring.io/spring-boot/reference/data/sql.html#data.sql.jpa-and-spring-data)
- [Spring Data JPA Repository Core Concepts](https://docs.spring.io/spring-data/jpa/reference/repositories/core-concepts.html)
- [Spring Data JPA Entity 저장](https://docs.spring.io/spring-data/jpa/reference/jpa/entity-persistence.html)
- [MySQL Primary Key Guidance](https://dev.mysql.com/doc/refman/8.4/en/using-innodb-tables.html)
