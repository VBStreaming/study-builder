<!-- notion-page-id: 3a56e559a65081658303f1c398aefc40 -->
<!-- source-title: 🐘 Gradle과 의존성 관리 -->
Spring Initializr에서 프로젝트를 생성할 때 `Gradle`을 선택했습니다. 그런데 Gradle이 정확히 무엇을 하는지는 아직 확인하지 않았습니다.
Java 파일을 작성했다고 바로 Spring Boot 애플리케이션을 실행할 수 있는 것은 아닙니다. 작성한 코드를 컴파일해야 하고, Spring Web이나 JPA 같은 외부 라이브러리를 내려받아야 하며, 테스트와 실행 가능한 JAR 생성도 필요합니다.
이 작업들을 매번 개발자가 직접 명령어로 처리하면 프로젝트마다 실행 방법이 달라질 수 있습니다. Gradle은 프로젝트를 어떤 순서로 빌드하고 어떤 외부 코드를 사용할지 정리해주는 Build Tool입니다.
```plain text
Java 코드 작성
→ Gradle이 필요한 Library 준비
→ Java 컴파일
→ 테스트
→ Spring Boot 실행 또는 JAR 생성
```
이번에는 `build.gradle`에 적힌 내용을 한 줄씩 보면서, 의존성을 추가했을 때 왜 새로운 Spring 기능을 사용할 수 있게 되는지 알아봅시다.
## 1. 빌드란 무엇인가
개발자가 작성한 소스 코드는 바로 배포되는 프로그램이 아닙니다. 일반적인 Java 프로젝트는 다음 과정을 거칩니다.
일반적인 Java 프로젝트는 소스 코드를 컴파일하고, 테스트를 실행하고, 필요한 리소스를 포함한 뒤 실행 가능한 결과물을 만드는 과정을 거칩니다. 이 전체 과정을 빌드라고 합니다.
이 전체 과정을 빌드라고 합니다.
Spring Boot 프로젝트에서는 Gradle이 다음 작업을 수행합니다.
- Java 소스 컴파일
- 필요한 라이브러리 다운로드
- 테스트 실행
- 실행 가능한 JAR 생성
- 애플리케이션 실행
- 생성 결과물 정리
## 2. Gradle의 핵심 개념
### Build
프로젝트를 결과물로 만드는 전체 과정과 환경입니다.
### Project
빌드할 소프트웨어 단위입니다. StudyMate 저장소는 하나의 루트 프로젝트로 시작합니다.
### Task
Gradle이 수행하는 하나의 작업 단위입니다.
<table header-row="true">
<tr>
<td>Task</td>
<td>수행하는 작업</td>
</tr>
<tr>
<td>`compileJava`</td>
<td>Java 코드를 컴파일합니다.</td>
</tr>
<tr>
<td>`test`</td>
<td>테스트를 실행합니다.</td>
</tr>
<tr>
<td>`build`</td>
<td>검사와 패키징을 수행합니다.</td>
</tr>
<tr>
<td>`bootRun`</td>
<td>Spring Boot 애플리케이션을 실행합니다.</td>
</tr>
<tr>
<td>`clean`</td>
<td>이전 빌드 결과를 삭제합니다.</td>
</tr>
</table>
### Build Script
어떤 Plugin과 의존성을 사용하고 프로젝트를 어떻게 빌드할지 선언하는 파일입니다.
```plain text
build.gradle
```
### Plugin
Gradle 프로젝트에 새로운 Task와 빌드 규칙을 추가합니다.
```javascript
plugins {
    id 'java'
    id 'org.springframework.boot'
}
```
`java` Plugin은 Java 컴파일과 테스트에 필요한 Task와 디렉터리 규칙을 제공합니다. Spring Boot Plugin은 `bootRun`, `bootJar` 등 Spring Boot 애플리케이션용 기능을 추가합니다.
## 3. Gradle Wrapper
프로젝트 루트에는 다음 파일이 있습니다.
```plain text
gradlew
gradlew.bat
gradle/wrapper/gradle-wrapper.jar
gradle/wrapper/gradle-wrapper.properties
```
Gradle Wrapper는 프로젝트가 지정한 Gradle 버전으로 빌드를 실행하는 스크립트입니다.
```bash
./gradlew build
```
Wrapper를 사용하면 팀원마다 Gradle을 따로 설치하거나 서로 다른 버전을 사용하는 문제를 줄일 수 있습니다. 필요한 Gradle 버전이 없다면 Wrapper가 내려받아 실행합니다.
<table header-row="true">
<tr>
<td>명령</td>
<td>사용하는 Gradle</td>
</tr>
<tr>
<td>`gradle build`</td>
<td>컴퓨터에 별도로 설치된 Gradle을 사용합니다.</td>
</tr>
<tr>
<td>`./gradlew build`</td>
<td>프로젝트가 지정한 Gradle 버전을 사용합니다.</td>
</tr>
</table>
교육과정과 CI에서는 Wrapper 명령을 사용합니다.
## 4. `settings.gradle`
```javascript
rootProject.name = 'studymate'
```
루트 프로젝트 이름과 멀티 프로젝트 구성을 정의합니다. 현재는 하나의 프로젝트이므로 이름을 확인하는 정도로 시작합니다.
## 5. `build.gradle` 기본 구조
```javascript
plugins {
    id 'java'
    id 'org.springframework.boot' version '...'
    id 'io.spring.dependency-management' version '...'
}

group = 'com.ducami'
version = '0.0.1-SNAPSHOT'

java {
    toolchain {
        languageVersion = JavaLanguageVersion.of(21)
    }
}

repositories {
    mavenCentral()
}

dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-web'
    testImplementation 'org.springframework.boot:spring-boot-starter-test'
}
```
각 블록을 구분해서 읽습니다.
<table header-row="true">
<tr>
<td>블록</td>
<td>역할</td>
</tr>
<tr>
<td>`plugins`</td>
<td>Gradle에 어떤 빌드 기능을 추가할지 정합니다.</td>
</tr>
<tr>
<td>`group`, `version`</td>
<td>프로젝트 결과물을 구분하는 정보를 정합니다.</td>
</tr>
<tr>
<td>`java.toolchain`</td>
<td>빌드에 사용할 Java 버전을 정합니다.</td>
</tr>
<tr>
<td>`repositories`</td>
<td>외부 라이브러리를 어디에서 찾을지 정합니다.</td>
</tr>
<tr>
<td>`dependencies`</td>
<td>프로젝트가 필요로 하는 라이브러리를 선언합니다.</td>
</tr>
</table>
## 6. 의존성이란 무엇인가
우리 프로젝트가 기능을 구현하기 위해 사용하는 외부 코드나 다른 모듈을 의존성이라고 합니다.
StudyMate가 Spring Web의 클래스와 기능을 사용한다면, StudyMate 프로젝트는 Spring Web에 의존한다고 표현합니다.
Gradle은 선언된 의존성을 Repository에서 찾고, 다운로드하고, 로컬에 캐시하며, 컴파일과 실행에 필요한 Classpath를 구성합니다.
## 7. 의존성 표기와 범위
```javascript
implementation 'org.springframework.boot:spring-boot-starter-web'
```
외부 모듈은 일반적으로 다음 좌표로 식별합니다.
```plain text
group : name : version
```
Spring Boot가 관리하는 의존성은 많은 경우 개별 버전을 직접 작성하지 않습니다. Spring Boot 버전에 맞는 호환성 있는 의존성 목록을 제공하기 때문입니다.
주요 의존성 범위는 다음과 같습니다.
<table header-row="true">
<tr>
<td>범위</td>
<td>의미</td>
</tr>
<tr>
<td>`implementation`</td>
<td>메인 코드의 컴파일과 실행에 필요</td>
</tr>
<tr>
<td>`compileOnly`</td>
<td>컴파일에는 필요하지만 실행 결과에는 포함하지 않음</td>
</tr>
<tr>
<td>`annotationProcessor`</td>
<td>컴파일 중 애너테이션을 처리하는 도구</td>
</tr>
<tr>
<td>`runtimeOnly`</td>
<td>컴파일보다는 실행 시점에 필요</td>
</tr>
<tr>
<td>`testImplementation`</td>
<td>테스트 코드 작성과 실행에 필요</td>
</tr>
</table>
Lombok은 다음처럼 사용합니다.
```javascript
compileOnly 'org.projectlombok:lombok'
annotationProcessor 'org.projectlombok:lombok'
```
Lombok은 `compileOnly`로 애너테이션 타입을 참조하고, `annotationProcessor`로 컴파일 과정에서 Getter와 생성자 코드를 생성합니다.
MySQL Driver는 일반적으로 애플리케이션 실행 시 DB 통신에 필요합니다.
```javascript
runtimeOnly 'com.mysql:mysql-connector-j'
```
## 8. Starter와 전이 의존성
```javascript
implementation 'org.springframework.boot:spring-boot-starter-web'
```
Starter는 웹 개발에 필요한 의존성을 편리하게 묶은 설명자입니다. Starter 하나를 추가했지만 실제로는 여러 의존성이 연결됩니다.
`spring-boot-starter-web`을 추가하면 Spring MVC, JSON 처리, 기본 로깅과 내장 Tomcat 관련 의존성이 전이 의존성으로 함께 연결됩니다.
의존성이 다시 필요로 하는 의존성을 전이 의존성이라고 합니다. Gradle은 이를 함께 해석합니다.
현재 의존성 트리는 다음 명령으로 확인할 수 있습니다.
```bash
./gradlew dependencies
```
특정 의존성이 왜 포함되었는지 확인할 때는 `dependencyInsight` Task를 사용할 수 있습니다.
## 9. 자주 사용하는 명령
```bash
./gradlew tasks
```
현재 프로젝트에서 사용할 수 있는 Task를 확인합니다.
```bash
./gradlew clean
```
`build/` 디렉터리의 기존 결과물을 삭제합니다.
```bash
./gradlew test
```
테스트를 실행합니다.
```bash
./gradlew build
```
컴파일, 테스트와 패키징을 수행합니다.
```bash
./gradlew bootRun
```
Spring Boot 애플리케이션을 실행합니다.
```bash
./gradlew bootJar
```
실행 가능한 Spring Boot JAR를 만듭니다.
## 10. 빌드 결과물
Gradle의 생성 결과는 일반적으로 `build/` 아래에 저장됩니다.
<table header-row="true">
<tr>
<td>경로</td>
<td>저장되는 결과</td>
</tr>
<tr>
<td>`build/classes`</td>
<td>컴파일된 클래스</td>
</tr>
<tr>
<td>`build/reports/tests`</td>
<td>테스트 결과 보고서</td>
</tr>
<tr>
<td>`build/libs`</td>
<td>생성된 JAR 파일</td>
</tr>
</table>
이 디렉터리는 다시 만들 수 있는 결과물이므로 보통 Git에 커밋하지 않습니다.
## 11. 직접 확인하는 실험
### 실험 A: Task 목록 확인
```bash
./gradlew tasks
```
Java Plugin과 Spring Boot Plugin이 어떤 Task를 추가했는지 찾습니다.
### 실험 B: 의존성 트리 확인
```bash
./gradlew dependencies
```
`spring-boot-starter-web` 아래에 어떤 라이브러리가 연결되어 있는지 확인합니다.
### 실험 C: 의존성 제거
`spring-boot-starter-web`을 잠시 제거한 뒤 Controller 코드가 컴파일되는지 확인합니다.
```plain text
예상 결과
→ @RestController, @GetMapping 등을 찾지 못하는 컴파일 오류
```
이 실험으로 의존성은 코드와 무관한 목록이 아니라, 프로젝트가 사용할 수 있는 클래스와 기능의 범위를 결정한다는 점을 확인합니다.
### 실험 D: Wrapper 버전 확인
```bash
./gradlew --version
```
JVM과 Gradle 버전을 확인하고 `gradle-wrapper.properties`의 버전과 비교합니다.
## 이 단계에서 반드시 이해할 내용
- 빌드는 컴파일·테스트·패키징을 포함하는 전체 과정입니다.
- Gradle은 프로젝트를 Task 단위로 빌드하고 외부 의존성을 관리합니다.
- Plugin은 새로운 Task와 빌드 규칙을 제공합니다.
- `build.gradle`은 실행 코드가 아니라 빌드 방법을 선언하는 스크립트입니다.
- 의존성 범위에 따라 컴파일·실행·테스트에서 사용하는 라이브러리가 달라집니다.
- Gradle Wrapper를 사용하면 프로젝트가 지정한 버전으로 동일하게 빌드할 수 있습니다.
## 공식 참고 문서
- [Gradle Core Concepts](https://docs.gradle.org/current/userguide/gradle_basics.html)
- [Gradle Wrapper](https://docs.gradle.org/current/userguide/gradle_wrapper.html)
- [Gradle Dependency Management](https://docs.gradle.org/current/userguide/dependency_management_basics.html)
- [Gradle Declaring Dependencies](https://docs.gradle.org/current/userguide/declaring_dependencies_basics.html)
- [Spring Boot Build Systems와 Starters](https://docs.spring.io/spring-boot/reference/using/build-systems.html)
