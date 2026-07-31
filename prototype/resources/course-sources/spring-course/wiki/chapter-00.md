# Chapter 00. Spring Boot 프로젝트 생성

이번 Chapter에서는 기능을 만들기 전에 Spring Boot 애플리케이션이 어떤 구조로 시작되는지 확인합니다. 애너테이션을 먼저 외우기보다 Java 객체, Spring Container, Gradle, HTTP와 JPA가 이후 코드에서 어떤 역할을 맡는지 연결하는 것이 목적입니다.

## 학습 목표

이 Chapter를 마치면 다음 내용을 설명할 수 있어야 합니다.

- Spring Framework와 Spring Boot의 관계
- 일반 Java 객체와 Spring Bean의 차이
- IoC와 DI가 Controller와 Service를 연결하는 방식
- Gradle Wrapper가 필요한 이유
- HTTP 요청, JSON, Entity와 DB가 이어지는 기본 흐름

## 00-1. StudyMate에서 만들 서비스

StudyMate는 사용자가 스터디를 만들고, 스터디마다 해야 할 일을 관리하는 REST API입니다. 과정은 다음 순서로 진행합니다.

| Chapter | 구현할 내용 |
| --- | --- |
| 00 | 프로젝트 시작 구조와 기초 개념 |
| 01 | Study 목록·상세 조회 |
| 02 | Study 생성·수정·삭제 |
| 03 | Study별 Todo와 연관관계 |
| 04 | 공통 응답과 전역 예외 처리 |
| 05 | 회원가입과 로그인 검증 |
| 06 | JWT 인증과 작성자 인가 |

최종 목표는 코드를 통째로 외우는 것이 아닙니다. 하나의 요청이 어느 객체를 거쳐 처리되며, 각 객체가 어떤 책임을 맡는지 설명할 수 있어야 합니다.

## 00-2. Framework가 필요한 이유

Java만으로도 HTTP 서버를 만들 수 있습니다. 하지만 실제 백엔드 애플리케이션에서는 요청 경로 연결, 객체 생성, DB 연결, 트랜잭션, 설정, 예외 응답과 테스트 환경을 반복해서 구성해야 합니다.

Framework는 이러한 공통 기반을 제공하고 개발자가 서비스의 핵심 기능에 집중할 수 있게 합니다. Spring Framework는 Java 애플리케이션에서 객체 생성과 연결, 웹 요청 처리, 트랜잭션과 데이터 접근 같은 기능을 제공합니다.

Library와 Framework의 차이는 실행 흐름을 누가 주도하는지에서 드러납니다. Library는 개발자 코드가 필요한 함수를 직접 호출합니다. Spring 애플리케이션에서는 Spring이 애플리케이션을 시작하고 요청에 맞는 Controller를 찾아 개발자 코드를 호출합니다.

```text
클라이언트 요청
→ 내장 Tomcat
→ Spring MVC
→ Controller
→ Service
→ Repository
→ Database
```

이처럼 Framework가 정한 실행 흐름 안에서 개발자 코드가 호출되는 구조를 제어의 역전이라고 설명할 수 있습니다.

## 00-3. Spring Container와 Bean

Spring Boot 애플리케이션이 시작되면 `ApplicationContext`가 만들어집니다. 이 Container는 다음 작업을 수행합니다.

- 어떤 클래스를 Spring Bean으로 만들지 찾습니다.
- Bean 객체를 생성합니다.
- 필요한 Bean 사이의 의존성을 연결합니다.
- 설정값을 적용합니다.
- 애플리케이션 종료까지 Bean의 생명주기를 관리합니다.

모든 Java 객체가 Bean은 아닙니다. Spring Container가 생성하고 관리하는 객체만 Bean입니다.

| 구분 | 생성과 관리 주체 |
| --- | --- |
| 일반 객체 | 개발자가 `new`로 생성하고 직접 관리 |
| Spring Bean | Spring Container가 생성하고 연결하며 관리 |

Controller가 Service를 직접 만들면 Controller가 객체 생성 방식까지 알아야 합니다.

```java
public class StudyController {
    private final StudyService studyService = new StudyService();
}
```

생성자 주입을 사용하면 Controller는 필요한 객체의 타입만 선언하고 실제 객체는 외부에서 전달받습니다.

```java
@RestController
public class StudyController {

    private final StudyService studyService;

    public StudyController(StudyService studyService) {
        this.studyService = studyService;
    }
}
```

IoC는 객체 생성과 연결의 제어를 Container가 맡는 원칙입니다. DI는 객체가 필요한 의존성을 직접 만들지 않고 외부에서 전달받는 방식이며, IoC를 구현하는 대표적인 방법입니다.

## 00-4. Spring Boot가 추가하는 것

Spring Boot는 Spring Framework를 없애거나 대체하지 않습니다. Spring을 더 빠르게 구성하고 실행할 수 있도록 다음 기능을 제공합니다.

### Starter

관련 라이브러리를 묶어 제공합니다.

```groovy
implementation 'org.springframework.boot:spring-boot-starter-web'
```

위 Starter에는 Spring MVC, JSON 변환과 내장 웹 서버에 필요한 의존성이 함께 연결됩니다.

### Auto-configuration

Classpath에 있는 라이브러리와 작성한 설정을 바탕으로 필요한 기본 구성을 준비합니다. Spring Web이 있으면 MVC와 내장 서버 구성을 준비하고, H2와 JPA가 있으면 내장 DB 연결에 필요한 기본 구성을 적용할 수 있습니다.

### Embedded Server

별도의 Tomcat 서버에 애플리케이션을 복사하지 않아도 됩니다. Spring Boot 애플리케이션과 함께 내장 서버를 실행합니다.

```bash
./gradlew bootRun
```

### Externalized Configuration

`application.yaml`, 환경변수와 실행 인자를 사용해 환경별 설정을 분리할 수 있습니다.

```yaml
spring:
  application:
    name: studymate
```

## 00-5. 시작 클래스 읽기

시작 템플릿의 메인 클래스는 다음과 같습니다.

```java
package com.ducami.studymate;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class StudymateApplication {

    public static void main(String[] args) {
        SpringApplication.run(StudymateApplication.class, args);
    }
}
```

`main()`은 JVM이 실행하는 시작점입니다. `SpringApplication.run()`은 Spring Container를 만들고 자동 구성과 Component Scan을 수행한 뒤 내장 서버를 시작합니다.

`@SpringBootApplication`은 다음 역할을 묶은 편의 애너테이션입니다.

- `@SpringBootConfiguration`: 주요 설정 클래스임을 표시합니다.
- `@EnableAutoConfiguration`: 의존성과 설정에 따른 자동 구성을 활성화합니다.
- `@ComponentScan`: 현재 패키지 아래의 Component 계열 클래스를 찾습니다.

따라서 시작 클래스는 보통 프로젝트의 최상위 패키지에 둡니다. 이후 작성할 `com.ducami.studymate.domain.*` 패키지가 Component Scan 범위 안에 들어가기 때문입니다.

## 00-6. Gradle과 의존성

소스 파일을 작성했다고 바로 실행 가능한 프로그램이 되는 것은 아닙니다. Java 컴파일, 외부 Library 다운로드, 테스트와 JAR 생성이 필요합니다. 이러한 전체 과정을 빌드라고 합니다.

Gradle은 Build Tool이며, `build.gradle`에는 Plugin과 의존성, Java 버전과 Task 설정이 선언됩니다.

```groovy
java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(21)
    }
}
```

현재 과정은 Java 21을 사용합니다.

```groovy
dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-web'
    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'
    implementation 'org.springframework.boot:spring-boot-starter-validation'

    compileOnly 'org.projectlombok:lombok'
    annotationProcessor 'org.projectlombok:lombok'

    runtimeOnly 'com.h2database:h2'
    runtimeOnly 'com.mysql:mysql-connector-j'
}
```

의존성 범위는 사용 시점을 표현합니다.

| 범위 | 의미 |
| --- | --- |
| `implementation` | 메인 코드의 컴파일과 실행에 필요 |
| `compileOnly` | 컴파일에는 필요하지만 실행 결과에는 직접 포함하지 않음 |
| `annotationProcessor` | 컴파일 중 애너테이션을 처리 |
| `runtimeOnly` | 실행할 때 필요 |
| `testImplementation` | 테스트 코드 작성과 실행에 필요 |

프로젝트에서는 시스템에 설치된 Gradle보다 Wrapper를 사용합니다.

```bash
./gradlew test
```

Wrapper를 사용하면 프로젝트가 지정한 Gradle 버전으로 같은 빌드를 실행할 수 있습니다.

## 00-7. HTTP와 JSON의 위치

클라이언트는 HTTP 요청을 보내고 서버는 HTTP 응답을 반환합니다. 요청을 구분할 때는 메서드와 경로를 함께 봅니다.

| 메서드 | 일반적인 역할 |
| --- | --- |
| `GET` | 조회 |
| `POST` | 생성 |
| `PUT` | 전체 수정 |
| `PATCH` | 일부 수정 |
| `DELETE` | 삭제 |

예를 들어 다음 두 요청은 경로가 같아도 서로 다른 Endpoint입니다.

```http
GET /api/v1/studies
POST /api/v1/studies
```

생성이나 수정 요청의 Body에는 JSON을 사용할 수 있습니다.

```json
{
  "title": "Spring Boot 스터디",
  "content": "매주 월요일에 진행합니다."
}
```

Spring MVC는 JSON Body를 Java Request DTO로 역직렬화하고, Controller가 반환한 Response DTO를 JSON으로 직렬화합니다.

## 00-8. 관계형 DB, JPA와 Hibernate

애플리케이션의 Java 객체는 서버가 종료되면 메모리에서 사라질 수 있습니다. Study와 Todo를 다음 실행에서도 유지하려면 Database에 저장해야 합니다.

관계형 DB는 데이터를 테이블의 행과 열로 저장합니다. 각 행을 고유하게 구분하는 값이 Primary Key입니다.

```text
tb_studies
+----+-----------------------+-------------------------+
| id | title                 | content                 |
+----+-----------------------+-------------------------+
|  1 | Spring Boot 스터디    | 매주 월요일 진행       |
+----+-----------------------+-------------------------+
```

Java 객체와 테이블 구조를 연결하는 방식을 ORM이라고 합니다. StudyMate에서는 세 개념을 구분해야 합니다.

| 기술 | 역할 |
| --- | --- |
| Jakarta Persistence, JPA | Java ORM의 표준 명세와 API |
| Hibernate ORM | JPA 규칙을 실제로 실행하는 구현체 |
| Spring Data JPA | Repository 작성을 편리하게 하는 Spring 프로젝트 |

흐름은 다음과 같습니다.

```text
Repository 메서드 호출
→ Spring Data JPA가 JPA 작업으로 연결
→ Hibernate가 SQL 생성
→ JDBC Driver가 DB와 통신
```

JPA를 하나의 Interface라고 표현하는 것은 정확하지 않습니다. JPA는 표준 명세이며 그 안에 `EntityManager` 같은 여러 Interface가 존재합니다.

## 00-9. 프로젝트 구조 확인

시작 템플릿에는 완성된 도메인 코드가 없습니다.

```text
studymate/
├── build.gradle
├── settings.gradle
├── gradlew
├── gradlew.bat
├── docs/
│   └── LEARNING.md
└── src/
    ├── main/
    │   ├── java/com/ducami/studymate/
    │   │   └── StudymateApplication.java
    │   └── resources/
    │       └── application.yaml
    └── test/
        └── java/com/ducami/studymate/
            └── StudymateApplicationTests.java
```

Chapter 01부터 필요한 패키지를 직접 만듭니다.

```text
com.ducami.studymate.domain.study
├── controller
├── dto
├── entity
├── repository
└── service
```

패키지를 나누는 이유는 파일을 보기 좋게 정리하는 데서 끝나지 않습니다. HTTP, 기능 처리, DB 접근, 저장 상태와 API 데이터가 서로 다른 책임을 갖도록 분리하기 위해서입니다.

## 직접 확인하기

먼저 테스트를 실행합니다.

```bash
./gradlew test --tests '*StudymateApplicationTests'
```

테스트가 성공하면 애플리케이션을 실행합니다.

```bash
./gradlew bootRun
```

로그에서 Spring Context와 내장 서버가 시작되는지 확인합니다. 아직 Controller를 만들지 않았으므로 `/api/v1/studies`를 호출해도 Study API가 존재하지 않는 것이 정상입니다.

## 학습 확인

- Spring Boot 안에서도 Spring Container와 Spring MVC가 동작한다는 점을 설명할 수 있나요?
- Bean을 개발자가 직접 `new`로 만들지 않아도 Controller 생성자에 전달되는 이유를 설명할 수 있나요?
- JPA, Hibernate와 Spring Data JPA의 역할을 각각 한 문장으로 구분할 수 있나요?
- `./gradlew test`가 어떤 과정을 수행하는지 설명할 수 있나요?

## 다음 Chapter

다음 Chapter에서는 Study 테이블을 Entity로 표현하고, Repository에서 조회한 값을 DTO로 바꿔 `GET /api/v1/studies`와 상세 조회 API를 구현합니다.

## 공식 참고 문서

- [Spring IoC Container와 Bean](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)
- [Spring Boot Auto-configuration](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html)
- [Spring Boot Build Systems](https://docs.spring.io/spring-boot/reference/using/build-systems.html)
- [Spring Boot 코드 구조](https://docs.spring.io/spring-boot/reference/using/structuring-your-code.html)
- [Spring MVC Annotated Controllers](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller.html)
- [Spring Data JPA](https://docs.spring.io/spring-data/jpa/reference/jpa.html)
