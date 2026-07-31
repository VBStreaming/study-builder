<!-- notion-page-id: 3a26e559a650816fbcb3f1223b0872f2 -->
<!-- source-title: 🧩 제네릭·예외·enum 읽기 -->
Chapter 04의 코드를 보면 다음과 같이 `< >`가 여러 번 겹친 타입이 등장합니다.
```java
ResponseEntity<ApiResponse<List<StudySummaryResponse>>>
```
또한 예외 클래스에서는 `extends`, 상태 코드에서는 `implements`가 사용됩니다. Java 문법을 모른 채 Spring 예외 처리 코드만 따라가면 각 클래스가 왜 연결되는지 이해하기 어렵습니다.
이번에는 `Box<T>`처럼 간단한 예제부터 시작해 제네릭을 읽는 방법을 확인하고, 예외 상속과 Interface가 `GlobalExceptionHandler`에서 어떻게 사용되는지 연결해봅시다.
이번 페이지에서는 제네릭 `T`를 `ApiResponse<T>`에 연결하고, Interface와 enum을 `StatusCode`로 연결합니다. 이어서 `ApplicationException`과 `StudyNotFoundException`의 상속 관계를 이해한 뒤, Spring MVC의 `@RestControllerAdvice`가 이를 공통 처리하는 과정을 확인합니다.
현재는 Java 제네릭 전체를 배우는 것이 아니라 Chapter 04 코드를 직접 읽고 작성할 수 있는 범위까지 이해하면 됩니다.
## 학습 목표
다음 타입을 읽을 수 있어야 합니다.
```java
ApiResponse<StudyResponse>
ApiResponse<List<StudySummaryResponse>>
ResponseEntity<ApiResponse<ErrorResponse>>
```
그리고 다음 상속 구조의 흐름을 설명할 수 있어야 합니다.
`StudyNotFoundException`은 `ApplicationException`을 상속하고, `ApplicationException`은 다시 `RuntimeException`을 상속합니다.
## 1. 제네릭이 필요한 이유
데이터를 담는 상자를 만든다고 가정합니다.
```java
public class Box {
    private Object data;
}
```
`Object`를 사용하면 어떤 타입이 들어 있는지 컴파일 단계에서 명확하게 확인하기 어렵고 꺼낼 때 형 변환이 필요할 수 있습니다.
제네릭을 사용하면 상자에 들어갈 타입을 함께 지정할 수 있습니다.
```java
public class Box<T> {
    private T data;
}
```
```java
Box<String>
Box<Long>
```
`T`는 실제 사용할 때 구체적인 타입으로 바뀌는 타입 매개변수입니다.
## 2. `ApiResponse<T>`
```java
public class ApiResponse<T> {
    private final int status;
    private final String message;
    private final T data;
}
```
`status`와 `message`는 모든 응답에서 같은 타입이고 `data`만 API마다 달라집니다.
<table header-row="true">
<tr>
<td>타입</td>
<td>`data`에 들어가는 값</td>
</tr>
<tr>
<td>`ApiResponse<StudyResponse>`</td>
<td>`StudyResponse`</td>
</tr>
<tr>
<td>`ApiResponse<List<StudySummaryResponse>>`</td>
<td>`StudySummaryResponse` 목록</td>
</tr>
<tr>
<td>`ApiResponse<ErrorResponse>`</td>
<td>`ErrorResponse`</td>
</tr>
</table>
공통 응답 껍데기는 재사용하면서 data 타입을 안전하게 유지할 수 있습니다.
## 3. 중첩 제네릭 읽기
안쪽부터 읽습니다.
```java
ResponseEntity<ApiResponse<List<StudySummaryResponse>>>
```
중첩 제네릭은 가장 안쪽부터 읽습니다. 먼저 `List<StudySummaryResponse>`는 Study 요약 응답의 목록입니다. `ApiResponse<...>`는 그 목록을 `data`로 가지는 공통 응답이고, 바깥의 `ResponseEntity<...>`는 그 공통 응답을 HTTP Body에 담습니다.
한 번에 전체를 읽지 말고 `< >`의 가장 안쪽부터 바깥쪽으로 이동합니다.
## 4. 제네릭 메서드
```java
public static <T> ResponseEntity<ApiResponse<T>> ok(
        String message,
        T data
) {
}
```
반환 타입 앞의 `<T>`는 이 메서드가 타입 매개변수를 직접 선언한다는 뜻입니다.
호출할 때는 Java 컴파일러가 전달된 `data` 타입을 보고 T를 추론합니다.
```java
ApiResponse.ok("조회 성공", studyResponse);
```
`studyResponse`의 타입이 `StudyResponse`이므로 이 호출에서 컴파일러는 `T`를 `StudyResponse`로 추론합니다.
## 5. Interface
Interface는 클래스가 제공해야 할 동작의 약속을 표현할 수 있습니다.
```java
public interface StatusCode {
    HttpStatus getHttpStatus();
    String getCode();
    String getMessage();
}
```
Study와 Todo의 상태 코드 enum이 같은 메서드를 제공하도록 만들 수 있습니다.
```java
public enum StudyStatusCode implements StatusCode {
}
```
`implements`는 해당 Interface의 약속을 구현한다는 뜻입니다.
## 6. Enum
Enum은 정해진 상수 집합을 타입으로 표현합니다.
```java
public enum TodoStatus {
    PENDING,
    DONE
}
```
문자열을 자유롭게 받는 것보다 가능한 값이 제한되고 오타를 컴파일 단계에서 줄일 수 있습니다.
Chapter 04에서는 상태 코드와 메시지를 함께 가지는 enum도 사용합니다.
```java
public enum StudyStatusCode implements StatusCode {
    STUDY_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "STUDY_404",
            "스터디를 찾을 수 없습니다."
    );
}
```
## 7. 상속
```java
public class ApplicationException extends RuntimeException {
}
```
`extends`는 기존 클래스의 특성과 동작을 이어받는 상속입니다.
```java
public class StudyNotFoundException
        extends ApplicationException {
}
```
구조는 다음과 같습니다.
`ApplicationException`은 `RuntimeException`의 하위 클래스이며, `StudyNotFoundException`과 `TodoNotFoundException`은 다시 `ApplicationException`의 하위 클래스입니다.
`GlobalExceptionHandler`가 `ApplicationException`을 처리하면 그 하위 예외들도 같은 처리 흐름으로 들어올 수 있습니다.
## 8. 사용자 정의 예외
다음 코드는 오류의 의미를 Java 타입으로 표현합니다.
```java
throw new StudyNotFoundException();
```
```java
throw new IllegalArgumentException(
        "스터디가 존재하지 않습니다."
);
```
두 코드 모두 예외를 발생시키지만 사용자 정의 예외는 이름만으로 상황을 더 정확하게 전달합니다.
<table header-row="true">
<tr>
<td>예외 타입</td>
<td>코드에서 드러나는 의미</td>
</tr>
<tr>
<td>`IllegalArgumentException`</td>
<td>어떤 도메인의 어떤 문제인지 추가 코드를 확인해야 합니다.</td>
</tr>
<tr>
<td>`StudyNotFoundException`</td>
<td>Study를 찾지 못한 상황이라는 의미가 타입 이름에 드러납니다.</td>
</tr>
</table>
## 9. Checked Exception과 Runtime Exception
Java 예외는 크게 컴파일러가 처리를 강제하는 Checked Exception과, 실행 중 발생할 수 있는 Runtime Exception 계열로 구분할 수 있습니다.
StudyMate의 도메인 예외는 `RuntimeException`을 상속하는 `ApplicationException` 아래에 둡니다.
입문 단계에서는 다음 정도로 이해합니다.
예상 가능한 API 실패가 발생하면 의미 있는 사용자 정의 예외를 던지고, 전역 예외 처리기가 이를 HTTP 오류 응답으로 변환합니다.
## 10. `Map`과 `LinkedHashMap`
Validation 실패에서는 필드별 오류를 이름과 메시지 쌍으로 모읍니다.
```java
Map<String, String> details = new LinkedHashMap<>();
```
Validation 오류를 저장하는 Map에서는 key가 필드 이름이고 value가 해당 필드의 오류 메시지입니다.
예시:
```json
{
  "title": "제목은 필수입니다.",
  "email": "올바른 이메일 형식이 아닙니다."
}
```
`LinkedHashMap`은 입력한 순서를 유지하는 Map 구현체입니다.
## 11. `@RestControllerAdvice`와 `@ExceptionHandler`
Java의 예외 상속 구조를 만든 뒤 Spring이 예외를 HTTP 응답으로 연결합니다.
```java
@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(ApplicationException.class)
    public ResponseEntity<ApiResponse<ErrorResponse>> handle(
            ApplicationException exception
    ) {
        return ApiResponse.error(exception.getStatusCode());
    }
}
```
Service에서 `StudyNotFoundException`이 발생하면 예외가 Controller 호출 흐름 밖으로 전달됩니다. `GlobalExceptionHandler`는 이를 `ApplicationException` 계열로 처리하고 `ErrorResponse`를 만들어 `404` JSON 응답을 반환합니다.
`@RestControllerAdvice`는 여러 Controller에 공통으로 적용되는 예외 처리 메서드를 둘 수 있게 합니다. `@ExceptionHandler`는 어떤 예외 타입을 처리할지 지정합니다.
## 12. 직접 실습
### 실습 A: 제네릭 상자
```java
public class Box<T> {
    private final T data;

    public Box(T data) {
        this.data = data;
    }

    public T getData() {
        return data;
    }
}
```
```java
Box<String> stringBox = new Box<>("hello");
Box<Long> longBox = new Box<>(1L);
```
### 실습 B: 예외 상속
```java
public class ApplicationException extends RuntimeException {
}

public class StudyNotFoundException
        extends ApplicationException {
}
```
`ApplicationException.class`를 대상으로 처리했을 때 하위 예외가 같은 흐름으로 들어오는 이유를 상속 그림으로 설명합니다.
## 이 단계에서 알아야 하는 범위
### 반드시 이해
- `T`가 실제 사용할 타입을 대신하는 타입 매개변수라는 점
- 중첩 제네릭을 안쪽부터 읽는 방법
- `implements`와 `extends`의 기본 차이
- 사용자 정의 예외 이름이 상황을 표현한다는 점
- 예외 상속을 이용해 공통 처리할 수 있다는 점
### 나중에 학습
- Wildcard와 bounded type
- Type Erasure
- Checked Exception 설계 논쟁
- 예외 처리기 우선순위
- Problem Details 표준
## 공식 참고 문서
- [Oracle Generic Types](https://docs.oracle.com/javase/tutorial/java/generics/types.html)
- [Oracle Generic Methods](https://docs.oracle.com/javase/tutorial/java/generics/methods.html)
- [Spring MVC Controller Advice](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html)
- [Spring MVC Exception Handler](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html)
