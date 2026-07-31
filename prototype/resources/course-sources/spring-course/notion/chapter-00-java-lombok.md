<!-- notion-page-id: 9496e559a65083d9a1ce01162e146617 -->
<!-- source-title: Java 기본 문법과 객체지향, Lombok -->
Spring은 Java 위에서 동작합니다. 따라서 Spring 애너테이션을 외우기 전에 Java 클래스, 객체, 생성자, 인터페이스, 제네릭 같은 기본 구조를 먼저 이해해야 합니다.
## 1. OOP(Object-Oriented Programming)
Java는 객체지향 언어로 객체의 상호작용을 기반으로 프로그램을 설게합니다.
예를 들어 Study 조회 API 하나만 보더라도 한 객체가 모든 일을 처리하지 않습니다.
<table header-row="true">
<tr>
<td>객체</td>
<td>맡은 역할</td>
</tr>
<tr>
<td>`StudyController`</td>
<td>HTTP 요청을 받습니다.</td>
</tr>
<tr>
<td>`StudyService`</td>
<td>조회 작업의 순서를 처리합니다.</td>
</tr>
<tr>
<td>`StudyRepository`</td>
<td>DB에서 Study를 조회합니다.</td>
</tr>
<tr>
<td>`StudyEntity`</td>
<td>DB에 저장된 Study 한 건을 표현합니다.</td>
</tr>
<tr>
<td>`StudyResponse`</td>
<td>클라이언트에게 전달할 응답 형태를 표현합니다.</td>
</tr>
</table>
각 객체는 하나의 역할만을 가지고 서로 필요한 객체를 사용하면서 기능이 완성됩니다.
같이 보면 좋은거:
<unknown url="https://app.notion.com/p/9496e559a65083d9a1ce01162e146617#95f6e559a6508278a92201e0dfdbeef8" alt="bookmark"/>
## 2. 클래스와 객체
클래스는 객체를 만들기 위한 설계입니다.
```java
public class Study {
    private String title;
    private String content;
}
```
이 클래스만 작성했다고 실제 Study 데이터가 생긴 것은 아닙니다. 객체는 클래스를 바탕으로 메모리에 만들어진 실제 값입니다.
```java
Study study = new Study();
```
여기서 `Study`는 클래스이고, `study`는 생성된 객체를 가리키는 변수입니다. `new Study()`가 실제 Study 객체를 메모리에 생성합니다.
Spring에서는 모든 객체를 개발자가 직접 `new`로 만들지는 않습니다. 어떤 객체는 Spring Container가 만들어 Bean으로 관리합니다. 하지만 Spring이 대신 만들어 준다고 해도 기본은 Java 객체입니다.
## 3. 필드와 메서드
필드는 객체가 가진 상태, 즉 데이터를 표현합니다.
```java
private String title;
private String content;
```
메서드는 객체가 수행할 수 있는 동작을 표현합니다.
```java
public void update(String title, String content) {
    this.title = title;
    this.content = content;
}
```
`this`는 현재 객체 자신을 뜻합니다.
```java
this.title = title;
```
왼쪽의 `this.title`은 객체의 필드이고, 오른쪽의 `title`은 메서드로 전달받은 매개변수입니다.
## 4. 접근 제어자
접근 제어자는 클래스, 필드, 생성자, 메서드를 어디에서 사용할 수 있는지 제한합니다.
<table header-row="true">
<tr>
<td>접근 제어자</td>
<td>의미</td>
</tr>
<tr>
<td>`public`</td>
<td>어디서든 접근 가능</td>
</tr>
<tr>
<td>`protected`</td>
<td>같은 패키지 또는 상속 관계에서 접근 가능</td>
</tr>
<tr>
<td>package-private<br>`(default)`</td>
<td>접근 제어자를 쓰지 않은 상태, 같은 패키지에서 접근 가능</td>
</tr>
<tr>
<td>`private`</td>
<td>같은 클래스 내부에서만 접근 가능</td>
</tr>
</table>
Entity의 필드는 보통 `private`으로 둡니다.
```java
private String title;
```
외부에서 다음처럼 필드를 직접 변경하지 못하게 합니다.
```java
study.title = "수정된 제목";
```
대신 객체가 허용한 메서드를 통해 변경합니다.
```java
study.update("수정된 제목", "수정된 내용");
```
이렇게 하면 객체의 상태를 아무 곳에서나 바꾸지 않고, 의미 있는 동작을 통해 바꿀 수 있습니다.
## 5. 캡슐화
캡슐화는 객체의 내부 데이터를 외부에 그대로 열어 두지 않고, 필요한 메서드를 통해 사용하게 만드는 방식입니다.
```java
public class StudyEntity {
    private String title;

    public String getTitle() { // getter
        return title;
    }

    public void updateTitle(String title) { // setter
        this.title = title;
    }
}
```
`title` 필드는 외부에서 직접 바꿀 수 없지만, `getTitle()`로 읽고 `updateTitle()`로 의도 있는 변경을 수행할 수 있습니다.
입문 단계에서는 다음 기준을 사용합니다.
입문 단계에서는 다음 기준을 사용합니다.
- 값을 외부에서 읽어야 한다면 Getter를 사용합니다.
- Entity의 값을 아무 곳에서나 바꾸게 하지 않기 위해 전체 Setter는 습관적으로 붙이지 않습니다.
- 상태 변경에는 `update()`, `validateOwner()`처럼 의도가 드러나는 메서드를 사용합니다.
## 6. Getter와 Setter
Getter는 필드 값을 읽는 메서드입니다.
```java
private String title;

public String getTitle() {
    return title;
}
```
Setter는 필드 값을 바꾸는 메서드입니다.
```java
public void setTitle(String title) {
    this.title = title;
}
```
Lombok의 `@Getter`와 `@Setter`는 이 반복 코드를 컴파일 과정에서 만들어 줍니다.
```java
@Getter
@Setter
public class StudyRequest {
    private String title;
}
```
위 코드는 대략 다음 메서드를 가지게 됩니다.
```java
public String getTitle() {
    return title;
}

public void setTitle(String title) {
    this.title = title;
}
```
다만 Entity에는 습관적으로 `@Setter`를 붙이지 않습니다. Setter는 모든 값을 외부에서 자유롭게 바꿀 수 있게 만들기 때문에 예기치 못한 문제가 발생할 수 있습니다.
## 7. 생성자
생성자는 객체가 만들어질 때 실행되는 특별한 메서드입니다. 클래스 이름과 같고 반환 타입을 쓰지 않습니다.
```java
public StudyEntity(String title, String content) {
    this.title = title;
    this.content = content;
}
```
```java
StudyEntity study = new StudyEntity(
        "Spring Boot 스터디",
        "매주 월요일 진행"
);
```
생성자를 사용하면 객체가 처음부터 필요한 값을 가진 상태로 만들어집니다.
## 8. 기본 생성자
매개변수가 없는 생성자를 기본 생성자라고 합니다.
```java
public StudyEntity() {
}
```
JPA Entity에는 기본 생성자가 필요합니다. JPA 구현체가 DB 조회 결과를 바탕으로 Entity 객체를 만들 때 사용할 수 있어야 하기 때문입니다.
하지만 외부 코드에서 의미 없는 빈 Entity를 쉽게 만들지 못하게 하려면 `protected` 기본 생성자를 사용합니다.
```java
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StudyEntity {
}
```
Lombok이 만드는 코드는 다음과 비슷합니다.
```java
protected StudyEntity() {
}
```
## 9. final 필드
```java
private final StudyRepository studyRepository;
```
`final` 필드는 생성된 뒤 다른 값으로 다시 대입할 수 없습니다.
```java
this.studyRepository = studyRepository;
```
생성자 안에서 한 번 값이 들어가면 이후에는 다음처럼 바꿀 수 없습니다.
```java
this.studyRepository = anotherRepository; // 불가능
```
Service가 실행 중간에 다른 Repository로 바뀌면 안 됩니다. 따라서 필수 의존성은 `final` 필드로 두고 생성자를 통해 받는 방식이 명확합니다.
## 10. Interface를 제대로 이해하기
Interface는 단순히 “메서드 이름만 적는 파일”이 아닙니다. **사용하는 쪽과 구현하는 쪽 사이의 약속을 타입으로 표현하는 Java 문법**입니다.
예를 들어 비밀번호를 처리하는 코드가 다음 기능을 필요로 한다고 가정합니다.
```plain text
비밀번호를 저장 가능한 형태로 변환한다.
입력 비밀번호와 저장된 값을 비교한다.
```
이 기능의 약속을 Interface로 표현할 수 있습니다.
```java
public interface PasswordEncoder {

    String encode(String rawPassword);

    boolean matches(
            String rawPassword,
            String encodedPassword
    );
}
```
Interface는 <span color="red">**어떻게 처리할 것인지**</span>보다 <span color="red">**어떤 기능을 제공해야 하는지**</span>를 먼저 정의합니다.
`PasswordEncoder` Interface는 구현체가 `encode()`와 `matches()` 기능을 제공해야 한다는 약속을 정의합니다.
### Interface 자체로 객체를 만들 수는 없다
Interface는 구현 코드가 완성된 일반 클래스가 아니므로 다음처럼 직접 객체를 만들 수 없습니다.
```java
PasswordEncoder encoder =
        new PasswordEncoder(); // 컴파일 오류
```
실제 동작을 작성한 구현 클래스가 필요합니다.
```java
public class SimplePasswordEncoder
        implements PasswordEncoder {

    @Override
    public String encode(String rawPassword) {
        return "encoded-" + rawPassword;
    }

    @Override
    public boolean matches(
            String rawPassword,
            String encodedPassword
    ) {
        return encode(rawPassword)
                .equals(encodedPassword);
    }
}
```
`implements`는 해당 클래스가 Interface의 약속을 구현한다는 뜻입니다.
<table header-row="true">
<tr>
<td>구분</td>
<td>역할</td>
</tr>
<tr>
<td>`PasswordEncoder`</td>
<td>사용할 수 있는 기능의 약속을 정의하는 Interface입니다.</td>
</tr>
<tr>
<td>`SimplePasswordEncoder`</td>
<td>그 약속에 맞는 실제 동작을 작성한 구현체입니다.</td>
</tr>
</table>
### Interface를 타입으로 사용하기
변수 타입은 Interface로 두고 실제 객체는 구현 클래스로 만들 수 있습니다.
```java
PasswordEncoder encoder =
        new SimplePasswordEncoder();
```
왼쪽과 오른쪽의 타입이 다른 것처럼 보이지만, `SimplePasswordEncoder`가 `PasswordEncoder`를 구현했기 때문에 가능합니다.
이렇게 작성하면 사용하는 코드는 구체적인 구현 방식보다 Interface가 제공하는 기능에 의존합니다.
```java
public class UserService {

    private final PasswordEncoder passwordEncoder;

    public UserService(
            PasswordEncoder passwordEncoder
    ) {
        this.passwordEncoder = passwordEncoder;
    }
}
```
`UserService`는 BCrypt인지 다른 방식인지 직접 결정하지 않습니다. `encode()`와 `matches()`를 제공하는 객체가 필요하다는 사실만 알고 있습니다.
### 구현체를 바꿀 수 있는 이유
```java
PasswordEncoder encoder =
        new SimplePasswordEncoder();
```
다른 구현체가 같은 Interface를 구현한다면 사용하는 코드는 크게 바꾸지 않고 교체할 수 있습니다.
```java
PasswordEncoder encoder =
        new AnotherPasswordEncoder();
```
이 구조를 이용하면 테스트용 구현체와 실제 구현체를 나누거나, 기술 선택을 한곳에서 관리하기 쉽습니다.
### 다형성
같은 Interface 타입으로 서로 다른 구현 객체를 다룰 수 있는 성질을 다형성이라고 합니다.
```java
List<String> names = new ArrayList<>();
```
이 코드에서도 왼쪽은 `List` Interface이고 오른쪽은 `ArrayList` 구현 클래스입니다.
필요에 따라 다른 구현체를 사용할 수도 있습니다.
```java
List<String> names = new LinkedList<>();
```
사용하는 코드는 `add()`, `get()` 같은 `List`의 약속을 기준으로 작성합니다.
### 오버라이드
구현 클래스가 Interface의 메서드를 구현할 때 `@Override`를 붙입니다.
```java
@Override
public String encode(String rawPassword) {
    return ...;
}
```
컴파일러가 정말 상위 타입의 메서드를 올바르게 구현했는지 검사할 수 있고, 코드를 읽는 사람도 새 메서드가 아니라 약속된 메서드의 구현이라는 사실을 알 수 있습니다.
### Interface에는 무엇을 작성할 수 있는가
입문 단계에서는 추상 메서드의 약속에 집중합니다.
```java
public interface StatusCode {
    int getStatus();
    String getMessage();
}
```
Java Interface는 상수, `default` 메서드, `static` 메서드 등도 가질 수 있지만, 처음에는 다음 기준을 먼저 이해합니다.
```plain text
Interface
→ 외부에 제공할 기능의 형태를 정의

Implementation
→ 그 기능이 실제로 동작하는 로직을 작성
```
### Spring DI와 Interface
Spring은 생성자 매개변수의 타입을 보고 주입할 Bean을 찾습니다.
```java
public UserService(
        PasswordEncoder passwordEncoder
) {
    this.passwordEncoder = passwordEncoder;
}
```
설정에서 구현 객체를 Bean으로 등록할 수 있습니다.
```java
@Bean
public PasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
}
```
```plain text
생성자가 요구하는 타입
→ PasswordEncoder

Spring Container에 등록된 객체
→ BCryptPasswordEncoder

두 타입의 관계
→ BCryptPasswordEncoder implements PasswordEncoder

결과
→ Spring이 구현 객체를 생성자에 주입
```
### JPA를 이해할 때 Interface가 중요한 이유
JPA는 정확히 말하면 하나의 Java Interface가 아니라 **ORM 동작을 정의한 표준 명세**입니다. 이 명세에는 애너테이션, Interface와 동작 규칙이 포함됩니다.
대표적인 핵심 Interface가 `EntityManager`입니다.
```java
public interface EntityManager {
    void persist(Object entity);
    <T> T find(Class<T> entityClass, Object primaryKey);
    void remove(Object entity);
}
```
개발자는 JPA가 정한 `EntityManager` API를 기준으로 작성할 수 있지만, Interface만으로는 SQL이 실행되지 않습니다. 실제 동작을 제공하는 JPA 구현체가 필요합니다.
StudyMate의 Spring Boot 구성에서는 일반적으로 **Hibernate ORM**이 JPA 구현체로 사용됩니다.
```plain text
Jakarta Persistence, JPA
→ 표준 명세와 API

EntityManager
→ JPA가 정의한 핵심 Interface

Hibernate ORM
→ JPA 명세를 실제로 구현
→ Entity 상태 관리
→ SQL 생성
→ JDBC를 통해 DB와 통신
```
또한 `JpaRepository`는 JPA 표준 Interface가 아니라 **Spring Data JPA가 제공하는 Repository Interface**입니다.
```java
public interface StudyRepository
        extends JpaRepository<StudyEntity, Long> {
}
```
이 구조는 뒤에서 다음처럼 연결됩니다.
```plain text
StudyRepository
→ 개발자가 선언한 Interface

JpaRepository
→ Spring Data JPA가 제공하는 Interface

Spring Data JPA
→ 런타임 Proxy 생성
→ 기본 CRUD는 SimpleJpaRepository에 위임

SimpleJpaRepository
→ JPA EntityManager 사용

Hibernate
→ EntityManager 동작 구현과 SQL 실행
```
즉, “JPA가 Repository Interface를 구현한다”라고 단순화하면 여러 계층이 섞입니다. 다음 세 가지를 구분해야 합니다.
```plain text
1. JPA
→ ORM 표준 명세

2. Hibernate
→ JPA 구현체

3. Spring Data JPA
→ JPA 위에서 Repository 개발을 편하게 해 주는 Spring 프로젝트
```
Chapter 00의 DB·JPA 페이지와 Chapter 01의 `StudyRepository`에서 이 구조를 실제 코드로 다시 확인합니다.
### Chapter 04의 Interface 사용
공통 오류 코드도 Interface로 약속을 정의합니다.
```java
public interface StatusCode {
    int getStatus();
    String getMessage();
}
```
```java
public enum StudyStatusCode
        implements StatusCode {
}
```
Study 오류와 Todo 오류가 서로 다른 enum이어도 Handler는 `StatusCode` 타입으로 동일하게 처리할 수 있습니다.
## 11. 상속
상속은 기존 클래스의 성격을 이어받아 새로운 클래스를 만드는 방식입니다.
```java
public class ApplicationException extends RuntimeException {
}
```
```java
public class StudyNotFoundException
        extends ApplicationException {
}
```
```plain text
RuntimeException
└── ApplicationException
    └── StudyNotFoundException
```
Chapter 04에서는 `StudyNotFoundException`이 `ApplicationException`의 한 종류이기 때문에 전역 예외 처리기가 한 번에 처리할 수 있습니다.
## 12. 제네릭
제네릭은 클래스나 메서드가 다룰 타입을 나중에 정할 수 있게 하는 문법입니다.
```java
public class ApiResponse<T> {
    private T data;
}
```
```plain text
ApiResponse<StudyResponse>
→ data가 StudyResponse 타입

ApiResponse<Long>
→ data가 Long 타입

ApiResponse<List<StudySummaryResponse>>
→ data가 StudySummaryResponse 목록 타입
```
제네릭은 Chapter 04 공통 응답에서 중요하게 다시 다룹니다. 지금은 `<T>`가 “나중에 실제 타입으로 바뀌는 자리”라고 이해하면 충분합니다.
## 13. Enum
Enum은 정해진 값 중 하나만 사용할 수 있게 하는 타입입니다.
```java
public enum TodoStatus {
    PENDING,
    DONE
}
```
문자열로 상태를 표현하면 오타나 제각각의 표현이 들어갈 수 있습니다.
```plain text
"DONE"
"done"
"finish"
"완료"
```
Enum을 사용하면 가능한 값을 코드에서 제한할 수 있습니다.
```java
TodoStatus status = TodoStatus.PENDING;
```
## 14. Java 애너테이션
`@Getter`, `@Service`, `@Entity`처럼 `@`로 시작하는 표현을 애너테이션이라고 합니다. 애너테이션은 코드에 추가 정보를 붙입니다.
하지만 모든 애너테이션이 같은 방식으로 동작하지 않습니다.
<table header-row="true">
<colgroup>
<col>
<col width="459">
</colgroup>
<tr>
<td>종류</td>
<td>예시</td>
</tr>
<tr>
<td>Lombok</td>
<td>`@Getter`, `@RequiredArgsConstructor`</td>
</tr>
<tr>
<td>Spring</td>
<td>`@Service`, `@RestController`</td>
</tr>
<tr>
<td>JPA</td>
<td>`@Entity`, `@ManyToOne`</td>
</tr>
<tr>
<td>Validation</td>
<td>`@NotBlank`, `@Size`</td>
</tr>
</table>
## 15. Lombok의 사용 예시
Lombok은 Java에서 반복적으로 작성하는 코드를 컴파일 과정에서 생성해 주는 도구입니다.
### @Getter
```java
@Getter
public class StudyResponse {
    private Long id;
    private String title;
}
```
대략 다음 메서드를 생성합니다.
```java
public Long getId() {
    return id;
}

public String getTitle() {
    return title;
}
```
### @NoArgsConstructor
```java
@NoArgsConstructor
public class CreateStudyRequest {
}
```
기본 생성자를 만듭니다.
```java
public CreateStudyRequest() {
}
```
### @RequiredArgsConstructor
```java
@RequiredArgsConstructor
public class StudyService {
    private final StudyRepository studyRepository;
}
```
초기화되지 않은 `final` 필드를 받는 생성자를 만듭니다.
```java
public StudyService(StudyRepository studyRepository) {
    this.studyRepository = studyRepository;
}
```
중요한 점은 다음입니다.
```plain text
Lombok
→ 생성자 코드를 만든다.

Spring
→ 생성자를 호출하면서 Bean을 전달한다.
```
`@RequiredArgsConstructor`가 DI를 수행하는 것이 아닙니다.
## 공식 참고 문서
- [Spring IoC Container와 Bean](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)
- [Spring Boot Auto-configuration](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html)
- [Spring Boot Build Systems와 Starters](https://docs.spring.io/spring-boot/reference/using/build-systems.html)
- [Gradle Core Concepts](https://docs.gradle.org/current/userguide/gradle_basics.html)
- [Gradle Wrapper](https://docs.gradle.org/current/userguide/gradle_wrapper.html)
- [Java Classes and Objects](https://dev.java/learn/classes-objects/)
- [Spring MVC Annotated Controllers](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html)
- [Spring Data JPA Repository Core Concepts](https://docs.spring.io/spring-data/jpa/reference/repositories/core-concepts.html)
