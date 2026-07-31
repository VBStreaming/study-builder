<!-- notion-page-id: a646e559a650823a9b4401875d622332 -->
<!-- source-title: Spring Framework와 Spring Boot는 무엇인가? -->
## 1. Framework가 필요한 이유
Java, Python 자체만으로도 웹 서버와 백엔드 애플리케이션을 만들 수 있습니다. 하지만 실제 서비스를 만들기 위해서는 다음과 같은 작업이 반복됩니다:
- HTTP 요청을 읽고 적절한 메서드로 연결하기
- 객체를 생성하고 서로 연결하기
- 데이터베이스 연결과 트랜잭션 관리하기
- 설정값을 읽고 실행 환경에 맞게 적용하기
- 예외를 HTTP 응답으로 변환하기
- 테스트 환경 만들기
Framework가 없다면 이런 기능들을 처음부터 계속 만들어야 하며 저희가 실질적으로 구현해야하는 핵심 기능(예: 스터디 모집)을 만드는 것 보다 이 기능을 만들기 위한 기반을 만드는 데 많은 시간이 듭니다.
Spring은 이런 반복적인 애플리케이션 기반을 제공하고 개발자가 서비스의 핵심 기능을 구현하는데 집중할 수 있도록 설게된 Java Framework입니다.
## 2. Library와 Framework의 차이
Library는 주로 개발자가 개발하고 있는 코드에 Library의 메서드를 직접 호출합니다.
```python
from bus_library import find_bus

query = input()
bus = list(find_bus(query=query))
print(f"{query}를 검색한 결과: {bus}")
```
위 코드에서 `bus_library` 를 불러와 `find_bus`메서드를 호출해 그 값을 사용하게 됩니다.
하지만 Framework는 다릅니다.
```java
SpringApplication.java
-> Bean 생성
-> HTTP 요청 확인
-> 알맞은 Controller 메서드 호출
-> 개발자의 비즈니스 로직 실행
```
이와 같이 Spring Framework가 제공하는 애플리케이션 위에서 개발자의 코드가 실행되게 됩니다.
따라서 Framework는 Framework가 제공하는 규칙 위에서 개발하게 됩니다.
## 3. Spring Framework의 역할
Spring Framework는 다음과 같은 역할을 담당합니다.
<table header-row="true">
<colgroup>
<col>
<col width="357">
</colgroup>
<tr>
<td>영역</td>
<td>사용 예시</td>
</tr>
<tr>
<td>Core Container</td>
<td>Bean 생성, IoC, DI</td>
</tr>
<tr>
<td>Spring MVC</td>
<td>Controller와 HTTP 요청 처리</td>
</tr>
<tr>
<td>Transaction</td>
<td>`@Transactional`을 이용한 작업 단위 관리</td>
</tr>
<tr>
<td>Data Access 연동</td>
<td>JPA와 Repository 사용</td>
</tr>
<tr>
<td>Validation 연동</td>
<td>요청 DTO 검증</td>
</tr>
<tr>
<td>Test 지원</td>
<td>Controller와 Service 테스트</td>
</tr>
</table>
현재는 이런 것들이 있다는 것만 알고 자세하게 알지 않아도 됩니다.
## 4. Spring Container
Spring 애플리케이션이 실행되면 Spring Container가 만들어집니다. 일반적인 Spring 애플리케이션에서는 `ApplicationContext`가 이 역할을 담당합니다.
`ApplicationContext`는 애플리케이션을 시작하면서 다음 작업을 담당합니다.
- 어떤 객체를 Bean으로 만들지 확인합니다.
- Bean 객체를 생성합니다.
- Bean 사이의 의존성을 연결합니다.
- 설정값을 적용합니다.
- Bean의 생명주기를 관리합니다.
Spring에서 자체적으로 관리하는 객체를 Bean이라고 합니다.
<table header-row="true">
<tr>
<td>구분</td>
<td>생성과 관리 주체</td>
</tr>
<tr>
<td>일반 객체</td>
<td>개발자가 `new`로 생성하고 직접 관리합니다.</td>
</tr>
<tr>
<td>Spring Bean</td>
<td>Spring Container가 생성하고 필요한 객체와 연결하며 관리합니다.</td>
</tr>
</table>
모든 객체가 Bean이 아닙니다. Spring Container과 관리하는 객체만 Bean입니다.
## 5. IoC와 DI
다음 Controller는 Service를 직접 생성합니다.
```java
public class StudyController {
    private final StudyService studyService = new StudyService();
}
```
이 구조에서는 개발자가 모든 참조 필드의 객체를 직접 생성해야 합니다.
만약 StudyService에도 필드를 초기화 해야한다면 Controller에서 StudyService를 초기화 하기 위한 객체도 생성해야합니다.
Spring에서는 Bean을 통해 이 문제를 해결합니다.
```java
@RestController
public class StudyController {
    private final StudyService studyService;

    public StudyController(StudyService studyService) {
        this.studyService = studyService;
    }
}
```
StudyService와 StudyController가 Spring Container에서 관리하는 Bean 대상일 때, Spring은 StudyController를 초기화 하기 위해 자동으로 생성자를 이용해 필드에 Spring Container에서 관리하는 Bean을 자도으로 주입시켜 줍니다.
Spring Container는 먼저 `StudyService` Bean을 생성합니다. 그다음 `StudyController`의 생성자에 해당 Bean을 전달해 Controller 객체를 완성합니다.
이를 통해 두 가지 개념을 알 수 있습니다.
IoC(Inversion of Control, 제어의 역전): 객체의 생성, 생명주기 관리(객체의 생성과 삭제), 의존성 설정을 개발자가 아닌 스프링 컨테이너가 대신 수행하는 설계 원칙
DI(Dependency Injection, 의존성 주입): 객체 간의 결합도를 낮추고 유연성과 유지보수성을 높이기 위해, 객체가 필요로 하는 의존성(다른 객체)을 직접 생성하지 않고 **외부에서 주입**해주는 디자인 패턴
DI는 IoC를 구현하는 대표적인 방법입니다.
## 6. Spring Boot
Spring Framework만 사용해도 애플리케이션을 만들 수 있지만, 웹 서버·라이브러리 버전·Bean 설정 등을 직접 조합해야 하는 부분이 많습니다. Spring Boot는 Spring Framework 위에서 다음 작업을 단순화합니다.
### Starter
기능을 시작하는 데 필요한 관련 라이브러리 묶음을 제공합니다.
```javascript
implementation 'org.springframework.boot:spring-boot-starter-web'
```
이 한 의존성에는 Spring MVC, JSON 처리, 기본 웹 서버 등 웹 애플리케이션에 필요한 여러 의존성이 함께 연결됩니다.
### Auto-configuration
현재 프로젝트에 추가된 라이브러리와 개발자가 작성한 설정을 보고 필요한 기본 설정을 구성합니다.
예를 들어 Spring Web 의존성이 존재하면 Spring Boot는 MVC 웹 애플리케이션에 필요한 기본 설정, 내장 웹 서버와 JSON 변환기를 준비합니다.
자동 구성은 무조건 고정되는 설정이 아닙니다. 개발자가 직접 Bean이나 설정을 정의하면 필요한 부분을 교체할 수 있습니다.
### Embedded Server
별도의 Tomcat 서버에 애플리케이션 파일을 복사하지 않아도 됩니다. 애플리케이션 안에 포함된 웹 서버를 Java 프로그램과 함께 실행합니다.
Tomcat은 스프링 앞단에서 실제 클라이언트의 요청을 받는 서버라고 생각하면 편합니다.
```bash
./gradlew bootRun
```
Spring Boot 애플리케이션을 실행하면 내장 Tomcat이 시작되고, 기본적으로 8080 포트에서 HTTP 요청을 기다립니다.
### Externalized Configuration
`application.yaml`, 환경변수, 명령행 인자 등으로 실행 환경에 따라 설정을 변경할 수 있습니다.
```yaml
server:
  port: 8080
```
## 7. Spring과 Spring Boot의 관계
<table header-row="true">
<tr>
<td>구분</td>
<td>담당하는 역할</td>
</tr>
<tr>
<td>Spring Framework</td>
<td>Bean, DI, MVC, Transaction 같은 핵심 기능을 제공합니다.</td>
</tr>
<tr>
<td>Spring Boot</td>
<td>Spring 프로젝트를 빠르게 구성하고 실행할 수 있도록 Starter, 자동 구성과 내장 서버 등을 제공합니다.</td>
</tr>
</table>
Spring Boot가 Spring을 대체하는 것은 아닙니다. Spring Boot 애플리케이션 내부에서도 Spring Framework의 Container, Bean, MVC와 Transaction이 동작합니다.
## 8. @SpringBootApplication
```java
@SpringBootApplication
public class StudymateApplication {
    public static void main(String[] args) {
        SpringApplication.run(StudymateApplication.class, args);
    }
}
```
`@SpringBootApplication`은 다음 세 역할을 묶은 편의 애너테이션입니다.
`@SpringBootApplication`에는 세 가지 핵심 역할이 포함됩니다.
- `@SpringBootConfiguration`: 이 클래스가 주요 설정 클래스임을 표시합니다.
- `@EnableAutoConfiguration`: 의존성과 설정을 바탕으로 자동 구성을 활성화합니다.
- `@ComponentScan`: 현재 패키지 아래에서 Component 계열 클래스를 탐색합니다.
메인 클래스는 프로젝트의 최상위 루트 패키지에 두는 것이 좋습니다. 그래야 하위 패키지의 Controller, Service, Entity와 Repository를 탐색하기 쉽습니다.
## 9. 애플리케이션 시작 흐름
애플리케이션은 다음 순서로 시작됩니다.
1. JVM이 `main()`을 실행합니다.
2. `SpringApplication.run()`이 호출됩니다.
3. `ApplicationContext`가 생성됩니다.
4. 자동 구성 후보를 확인합니다.
5. Component Scan으로 Bean 후보를 탐색합니다.
6. Bean을 생성하고 DI를 수행합니다.
7. 내장 웹 서버를 시작합니다.
8. HTTP 요청을 기다립니다.
## 공식 참고 문서
- [Spring IoC Container와 Bean](https://docs.spring.io/spring-framework/reference/core/beans/introduction.html)
- [Spring Boot Auto-configuration](https://docs.spring.io/spring-boot/reference/using/auto-configuration.html)
- [Spring Boot Build Systems와 Starters](https://docs.spring.io/spring-boot/reference/using/build-systems.html)
- [`@SpringBootApplication`](https://docs.spring.io/spring-boot/api/java/org/springframework/boot/autoconfigure/SpringBootApplication.html)[ API](https://docs.spring.io/spring-boot/api/java/org/springframework/boot/autoconfigure/SpringBootApplication.html)
- [Spring Boot 코드 구조](https://docs.spring.io/spring-boot/reference/using/structuring-your-code.html)
