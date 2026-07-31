<!-- notion-page-id: 3a26e559a650816da3c9cd1aef6dea6f -->
<!-- source-title: 4️⃣ Chapter 04. 공통 응답과 전역 예외 처리 -->
Chapter 03까지 진행하면서 기능은 많이 늘어났습니다. 그런데 존재하지 않는 스터디를 조회해보면 `IllegalArgumentException`이 발생하고, API마다 성공 응답의 형태도 제각각입니다.
현재 목록 조회는 데이터 배열을 반환하고, 생성은 Body 없이 `201 Created`를 반환합니다. 반면 존재하지 않는 스터디를 조회하면 정리되지 않은 예외 응답이 발생합니다.
기능 자체는 동작하지만 클라이언트 입장에서는 성공과 실패 응답을 매번 다른 방식으로 처리해야 합니다. Controller마다 `try-catch`를 작성하기 시작하면 정상적인 요청 처리 코드와 오류 처리 코드가 한곳에 섞이게 됩니다.
이번 챕터에서는 이러한 문제를 직접 확인한 뒤 공통 응답과 전역 예외 처리를 추가해봅시다. 이 과정에서 Java의 Interface, 상속, 제네릭이 Spring 코드 안에서 실제로 어떻게 사용되는지도 함께 확인합니다.
제네릭과 예외 상속이 아직 익숙하지 않다면 [제네릭·예외·enum 읽기](https://app.notion.com/p/3a26e559a650816fbcb3f1223b0872f2)를 먼저 보고 시작하도록 합시다.
> 완성 결과는 [`chapter/04-response-exception`](https://github.com/DUCAMI-10th/studymate-sample/tree/chapter/04-response-exception) 브랜치에서 확인할 수 있습니다.
## 현재 코드의 문제부터 확인하기
### 문제 A — 성공 응답 모양이 서로 다르다
<table header-row="true">
<tr>
<td>API 종류</td>
<td>현재 응답 형태</td>
</tr>
<tr>
<td>목록 조회</td>
<td>DTO 배열을 반환합니다.</td>
</tr>
<tr>
<td>상세 조회</td>
<td>DTO 객체를 반환합니다.</td>
</tr>
<tr>
<td>생성</td>
<td>Body 없이 `201 Created`를 반환합니다.</td>
</tr>
<tr>
<td>수정·삭제</td>
<td>Body 없이 `204 No Content`를 반환합니다.</td>
</tr>
</table>
HTTP 관점에서는 모두 가능한 설계입니다. 다만 이 프로젝트에서는 프론트엔드가 상태·메시지·데이터를 같은 구조로 읽도록 공통 응답을 도입합니다.
### 문제 B — 예외 의미가 약하다
```java
throw new IllegalArgumentException(
        "스터디가 존재하지 않습니다."
);
```
문자열을 읽기 전에는 어떤 도메인의 어떤 실패인지 분명하지 않습니다.
```java
throw new StudyNotFoundException();
```
사용자 정의 타입은 예외 이름 자체로 실패 상황을 표현합니다.
### 문제 C — 예외와 HTTP 상태 코드가 연결되지 않는다
`IllegalArgumentException`을 던졌다고 자동으로 `404 Not Found`가 되지 않습니다.
현재는 Service에서 예외가 발생해도 이를 어떤 HTTP 상태와 응답으로 표현할지 별도 규칙이 없습니다. 따라서 기본 `500` 또는 프레임워크의 기본 오류 응답으로 처리될 수 있습니다.
### 문제 D — Controller마다 try-catch를 쓰고 싶어진다
다음 코드를 모든 Controller에 반복하면 HTTP 처리와 비즈니스 호출 코드가 섞입니다.
```java
try {
    return ...;
} catch (StudyNotFoundException exception) {
    return ...;
}
```
Spring MVC는 공통 예외 처리 기능을 제공하므로 이 반복을 제거할 수 있습니다.
## 이번 챕터의 학습 순서
1. 기존 실패 응답을 기록합니다.
2. `StatusCode` Interface를 작성합니다.
3. 도메인별 `StatusCode` enum을 작성합니다.
4. `ApplicationException`을 작성합니다.
5. Study·Todo 도메인 예외를 작성합니다.
6. Service의 `IllegalArgumentException`을 교체합니다.
7. `ErrorResponse`를 작성합니다.
8. `GlobalExceptionHandler`를 작성합니다.
9. Validation 오류 처리를 추가합니다.
10. `ApiResponse<T>`를 작성합니다.
11. Controller의 성공 응답을 변경합니다.
12. 모든 정상·실패 API를 다시 실행합니다.
예외 클래스, Handler와 공통 응답을 한꺼번에 복사하지 않습니다. 각 단계에서 무엇이 달라졌는지 응답을 비교합니다.
## 오류를 Java 타입으로 표현하기
## 상태 정보의 공통 계약
```java
public interface StatusCode {

    HttpStatus getHttpStatus();

    String getCode();

    String getMessage();
}
```
Study, Todo, User 오류가 서로 다른 enum에 있어도 Handler는 `StatusCode` 타입으로 동일하게 읽을 수 있습니다.
`StudyStatusCode`, `TodoStatusCode`, `GlobalStatusCode`가 모두 `StatusCode` Interface를 구현하도록 만들어 Handler가 동일한 방식으로 상태 정보를 읽게 합니다.
Interface는 “각 상태 코드 타입이 이 세 정보를 제공해야 한다”는 계약입니다.
## StudyStatusCode 작성
```java
@Getter
@RequiredArgsConstructor
public enum StudyStatusCode implements StatusCode {

    STUDY_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "STUDY_404",
            "스터디를 찾을 수 없습니다."
    );

    private final HttpStatus httpStatus;
    private final String code;
    private final String message;
}
```
하나의 오류에 필요한 정보를 한곳에 모읍니다.
<table header-row="true">
<tr>
<td>정보</td>
<td>값</td>
</tr>
<tr>
<td>HTTP 상태</td>
<td>`404 Not Found`</td>
</tr>
<tr>
<td>애플리케이션 오류 코드</td>
<td>`STUDY_404`</td>
</tr>
<tr>
<td>사용자 메시지</td>
<td>`스터디를 찾을 수 없습니다.`</td>
</tr>
</table>
`STUDY_404`는 HTTP 표준 코드가 아니라 이 프로젝트가 정의한 애플리케이션 오류 식별자입니다. 프론트엔드는 메시지 문자열보다 안정적인 코드를 기준으로 분기할 수 있습니다.
## ApplicationException 작성
```java
@Getter
public class ApplicationException
        extends RuntimeException {

    private final StatusCode statusCode;

    public ApplicationException(StatusCode statusCode) {
        super(statusCode.getMessage());
        this.statusCode = statusCode;
    }
}
```
모든 도메인 예외가 공통 상태 정보를 갖게 합니다.
`ApplicationException`은 `RuntimeException`을 상속하고, `StudyNotFoundException`, `TodoNotFoundException`, `EmailAlreadyExistsException` 같은 도메인 예외가 다시 `ApplicationException`을 상속합니다.
Spring의 기본 트랜잭션 규칙에서는 일반적으로 `RuntimeException` 계열이 메서드 밖으로 전파되면 rollback 대상이 됩니다. 예외 처리와 트랜잭션은 별개 기능이지만, 실패를 나타내는 예외가 트랜잭션 결과에도 영향을 줄 수 있음을 기억합니다.
## 도메인 예외 작성
```java
public class StudyNotFoundException
        extends ApplicationException {

    public StudyNotFoundException() {
        super(StudyStatusCode.STUDY_NOT_FOUND);
    }
}
```
```java
public class TodoNotFoundException
        extends ApplicationException {

    public TodoNotFoundException() {
        super(TodoStatusCode.TODO_NOT_FOUND);
    }
}
```
Service 코드를 바꿉니다.
```java
if (studyOptional.isEmpty()) {
    throw new StudyNotFoundException();
}
```
예외 타입이 도메인 언어가 됩니다.
Study를 찾지 못한 상황은 `StudyNotFoundException`, Todo를 찾지 못한 상황은 `TodoNotFoundException`으로 표현합니다.
## 실패 응답 설계
## ErrorResponse 작성
```java
@Getter
public class ErrorResponse {

    private final String code;
    private final String message;
    private final Map<String, String> details;
    private final LocalDateTime timestamp;

    public ErrorResponse(
            String code,
            String message,
            Map<String, String> details,
            LocalDateTime timestamp
    ) {
        this.code = code;
        this.message = message;
        this.details = details;
        this.timestamp = timestamp;
    }

    public static ErrorResponse from(
            StatusCode statusCode
    ) {
        return new ErrorResponse(
                statusCode.getCode(),
                statusCode.getMessage(),
                null,
                LocalDateTime.now()
        );
    }
}
```
예시:
```json
{
  "code": "STUDY_404",
  "message": "스터디를 찾을 수 없습니다.",
  "details": null,
  "timestamp": "2026-07-22T13:30:00"
}
```
각 필드의 책임은 다음과 같습니다.
<table header-row="true">
<tr>
<td>필드</td>
<td>역할</td>
</tr>
<tr>
<td>`code`</td>
<td>프로그램이 오류 종류를 구분하는 코드</td>
</tr>
<tr>
<td>`message`</td>
<td>사람이 읽는 설명</td>
</tr>
<tr>
<td>`details`</td>
<td>Validation처럼 추가 정보가 필요한 오류</td>
</tr>
<tr>
<td>`timestamp`</td>
<td>응답 생성 시각</td>
</tr>
</table>
`details == null`을 JSON에서 숨길지 그대로 보여 줄지는 응답 정책입니다. 숨기려면 Jackson의 `@JsonInclude` 같은 설정을 사용할 수 있지만, 이번 단계에서는 실제 응답이 문서 예시와 일치하는지 먼저 확인합니다.
## Handler 없이 예외를 던져 보기
도메인 예외로 교체했지만 Handler를 아직 만들지 않은 상태에서 `GET /api/v1/studies/999999` 요청을 보내봅니다.
예외 이름은 명확해졌지만 HTTP 404 JSON 응답으로 자동 변환되지는 않습니다. Java에서 오류를 의미 있게 표현하는 것과 HTTP 응답 처리를 완성하는 것은 서로 다른 단계입니다.
이 차이를 확인한 뒤 Handler를 추가합니다.
## 전역 예외 처리
## Spring MVC의 예외 처리 흐름
Controller 호출 과정에서 예외가 밖으로 전달되면 `DispatcherServlet` 수준의 예외 해결 과정이 시작됩니다.
Spring MVC의 예외 처리는 다음 순서로 진행됩니다.
1. Controller 또는 Service에서 예외가 발생합니다.
2. 예외가 `DispatcherServlet`까지 전달됩니다.
3. `HandlerExceptionResolver` 계열이 처리기를 탐색합니다.
4. 알맞은 `@ExceptionHandler` 메서드를 선택합니다.
5. Handler가 `ResponseEntity`를 반환합니다.
6. 반환값이 JSON으로 직렬화됩니다.
세부 Resolver 구현 이름을 외울 필요는 없지만, 예외 Handler도 Spring MVC 요청 처리 과정의 일부라는 점을 이해해야 합니다.
## `@RestControllerAdvice`
```java
@RestControllerAdvice
public class GlobalExceptionHandler {
}
```
`@RestControllerAdvice`는 여러 Controller에 공통 적용되는 `@ControllerAdvice`와 Handler 반환값을 HTTP Body로 직렬화하는 `@ResponseBody`의 역할을 함께 가집니다.
또한 Component 계열이므로 Component Scan을 통해 Spring Bean으로 등록됩니다.
## ApplicationException 처리
```java
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ApplicationException.class)
    public ResponseEntity<ErrorResponse>
    handleApplicationException(
            ApplicationException exception
    ) {
        StatusCode statusCode =
                exception.getStatusCode();

        ErrorResponse response =
                ErrorResponse.from(statusCode);

        return ResponseEntity
                .status(statusCode.getHttpStatus())
                .body(response);
    }
}
```
처리 흐름:
`StudyNotFoundException`이 발생하면 `ApplicationException` 처리 메서드가 선택됩니다. Handler는 `StudyStatusCode`를 읽어 `ErrorResponse`를 만들고 `404 Not Found`로 반환합니다.
Handler는 구체적인 Service를 알지 않습니다. 예외가 가진 `StatusCode` 계약만 읽습니다.
## 왜 Controller마다 try-catch가 필요 없는가
<table header-row="true">
<tr>
<td>구성 요소</td>
<td>책임</td>
</tr>
<tr>
<td>Controller</td>
<td>요청을 받고 Service를 호출합니다.</td>
</tr>
<tr>
<td>Service</td>
<td>기능을 처리하며 실패하면 의미 있는 예외를 발생시킵니다.</td>
</tr>
<tr>
<td>`GlobalExceptionHandler`</td>
<td>발생한 예외를 HTTP 오류 응답으로 변환합니다.</td>
</tr>
</table>
역할이 나뉘기 때문에 Controller의 정상 흐름이 간결하게 유지됩니다.
```java
@GetMapping("/{id}")
public ResponseEntity<StudyResponse> findById(
        @PathVariable Long id
) {
    return ResponseEntity.ok(
            studyService.findById(id)
    );
}
```
## Validation 실패 처리
## Validation 실패는 어떤 예외인가
다음 요청은 `@NotBlank`를 통과하지 못합니다.
```json
{
  "title": "   ",
  "content": "빈 제목"
}
```
`@Valid @RequestBody` 검증이 실패하면 기본적으로 `MethodArgumentNotValidException`이 발생합니다.
1. JSON 역직렬화
2. Bean Validation
3. 실패
4. Controller 메서드 본문 실행 안 됨
5. `MethodArgumentNotValidException`
이 예외는 우리가 만든 `ApplicationException`의 하위 타입이 아니므로 별도 Handler가 필요합니다.
## 필드별 오류 수집
```java
@ExceptionHandler(
        MethodArgumentNotValidException.class
)
public ResponseEntity<ErrorResponse>
handleValidationException(
        MethodArgumentNotValidException exception
) {
    Map<String, String> details =
            new LinkedHashMap<>();

    for (FieldError fieldError
            : exception.getBindingResult()
                    .getFieldErrors()) {
        details.put(
                fieldError.getField(),
                fieldError.getDefaultMessage()
        );
    }

    ErrorResponse response = ErrorResponse.from(
            GlobalStatusCode.INVALID_INPUT_VALUE,
            details
    );

    return ResponseEntity
            .badRequest()
            .body(response);
}
```
예시:
```json
{
  "code": "GLOBAL_400",
  "message": "입력값이 올바르지 않습니다.",
  "details": {
    "title": "제목은 필수입니다."
  },
  "timestamp": "2026-07-22T13:30:00"
}
```
`LinkedHashMap`은 필드 오류를 입력 순서대로 유지하는 데 사용할 수 있습니다. 한 필드에 여러 제약이 실패하면 현재 Map 구조에서는 마지막 메시지가 남을 수 있습니다. 모든 메시지를 보존하려면 `Map<String, List<String>>` 구조를 고려할 수 있습니다.
## 공통 성공 응답
## 공통 응답이 반드시 필요한가
다음 두 설계는 모두 가능합니다.
### 직접 데이터 반환
```json
{
  "id": 1,
  "title": "Spring Boot 스터디"
}
```
### 공통 Envelope 사용
```json
{
  "status": 200,
  "message": "스터디를 조회했습니다.",
  "data": {
    "id": 1,
    "title": "Spring Boot 스터디"
  }
}
```
공통 Envelope는 프로젝트 정책입니다. 모든 API가 반드시 사용해야 하는 Spring 규칙은 아닙니다. StudyMate에서는 프론트엔드와 테스트가 같은 구조로 응답을 읽도록 선택합니다.
## `ApiResponse<T>` 작성
```java
public class ApiResponse<T> {

    private final int status;
    private final String message;
    private final T data;

    public ApiResponse(
            int status,
            String message,
            T data
    ) {
        this.status = status;
        this.message = message;
        this.data = data;
    }

    public int getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }

    public T getData() {
        return data;
    }
}
```
`T`는 API마다 다른 data 타입입니다.
- **`ApiResponse<StudyResponse>`**
	- data가 StudyResponse
- **`ApiResponse<List<StudySummaryResponse>>`**
	- data가 Study 목록
- **`ApiResponse<Long>`**
	- data가 생성된 ID
- **`ApiResponse<Void>`**
	- data가 없음
## 중첩 제네릭 읽기
```java
ResponseEntity<
        ApiResponse<
                List<StudySummaryResponse>
        >
>
```
안쪽부터 읽습니다.
- **`List<StudySummaryResponse>`**
	- Study 요약 목록
- **`ApiResponse<List<...>>`**
	- 목록을 data로 가진 공통 응답
- **`ResponseEntity<ApiResponse<...>>`**
	- 공통 응답을 HTTP Body로 가진 응답
## 정적 Factory Method
```java
public static <T>
ResponseEntity<ApiResponse<T>> ok(
        String message,
        T data
) {
    return of(
            HttpStatus.OK,
            message,
            data
    );
}
```
```java
public static <T>
ResponseEntity<ApiResponse<T>> created(
        String message,
        T data
) {
    return of(
            HttpStatus.CREATED,
            message,
            data
    );
}
```
```java
private static <T>
ResponseEntity<ApiResponse<T>> of(
        HttpStatus status,
        String message,
        T data
) {
    ApiResponse<T> response = new ApiResponse<>(
            status.value(),
            message,
            data
    );

    return ResponseEntity
            .status(status)
            .body(response);
}
```
Controller는 응답 생성의 세부 과정보다 의미를 읽기 쉽게 표현합니다.
```java
return ApiResponse.ok(
        "스터디 목록을 조회했습니다.",
        studyService.findAll()
);
```
## HTTP 상태 코드와 Body의 status
공통 응답의 `status` 필드는 실제 HTTP 상태 코드를 대체하지 않습니다.
- **HTTP Status Line**
	- 클라이언트와 프록시가 표준으로 해석
- **JSON의 status 필드**
	- 애플리케이션 응답 데이터
두 값은 일치해야 합니다.
- HTTP 404
- `Body status = 404`
HTTP는 200인데 Body에만 404를 쓰는 설계는 피합니다.
## Controller 성공 응답 변경
목록:
```java
@GetMapping
public ResponseEntity<
        ApiResponse<List<StudySummaryResponse>>
> findAll() {
    return ApiResponse.ok(
            "스터디 목록을 조회했습니다.",
            studyService.findAll()
    );
}
```
생성:
```java
@PostMapping
public ResponseEntity<ApiResponse<Long>> create(
        @RequestBody @Valid
        CreateStudyRequest request
) {
    Long studyId = studyService.save(request);

    return ApiResponse.created(
            "스터디를 등록했습니다.",
            studyId
    );
}
```
Chapter 02에서 사용하지 않던 생성 ID를 이제 응답 데이터에 포함합니다.
## 204에서 200으로 바뀌는 이유
기존 수정·삭제는 Body가 없어서 204를 사용했습니다.
- **`204 No Content`**
	- Body가 없어야 함
공통 응답에 성공 메시지를 담으면 Body가 생기므로 200을 사용합니다.
```java
return ApiResponse.ok(
        "스터디를 수정했습니다."
);
```
```json
{
  "status": 200,
  "message": "스터디를 수정했습니다.",
  "data": null
}
```
두 정책 중 하나를 일관되게 선택해야 합니다.
- 204 + Body 없음
- 또는
- 200 + 공통 응답 Body
## 생성 메서드 애너테이션 점검
완성 브랜치와 비교할 때 다음 애너테이션이 빠지지 않았는지 반드시 확인합니다.
Study 생성:
```java
@RequestBody @Valid CreateStudyRequest request
```
Todo 생성:
```java
@PathVariable Long studyId,
@RequestBody @Valid CreateTodoRequest request
```
- `@RequestBody`가 없으면 JSON Body 변환 흐름이 깨집니다.
- `@Valid`가 없으면 DTO 제약이 실행되지 않습니다.
- `@PathVariable`이 없으면 URL의 Study ID를 명시적으로 연결하지 못합니다.
## 직접 확인하기
### Handler 전후 비교
같은 존재하지 않는 ID 요청을 세 시점에 실행합니다.
1. IllegalArgumentException 상태
2. 사용자 정의 예외만 만든 상태
3. GlobalExceptionHandler까지 연결한 상태
Java 코드 의미와 HTTP 응답이 각각 언제 개선되는지 기록합니다.
### 구체적인 Handler와 넓은 Handler
```java
@ExceptionHandler(Exception.class)
```
모든 예외를 한 메서드에서 잡는 경우와 도메인 예외·Validation 예외를 구분하는 경우를 비교합니다. 넓은 Handler는 예상하지 못한 버그까지 정상적인 도메인 오류처럼 숨길 수 있습니다.
### HTTP와 Body status 불일치
임시로 HTTP 200과 Body 404를 만들어 API 도구에서 어떻게 보이는지 확인한 뒤 되돌립니다.
### 필드 오류 여러 개
이름과 내용에 여러 제약을 추가하고 동시에 실패시켜 `details`가 어떻게 구성되는지 확인합니다.
### Controller try-catch
한 API에만 try-catch를 작성해 본 뒤 Global Handler와 중복되는 책임을 비교하고 제거합니다.
## 학습 확인
- 공통 응답이 Spring 필수 규칙이 아니라 프로젝트 정책임을 설명할 수 있습니다.
- `ApiResponse<T>`의 타입을 안쪽부터 읽을 수 있습니다.
- 사용자 정의 예외와 상태 코드 enum의 역할을 구분할 수 있습니다.
- 예외 상속을 이용해 공통 처리하는 원리를 설명할 수 있습니다.
- `@RestControllerAdvice`가 Bean으로 등록되고 여러 Controller에 적용되는 흐름을 설명할 수 있습니다.
- Validation 실패와 도메인 실패를 서로 다른 Handler에서 처리할 수 있습니다.
- 실제 HTTP 상태 코드와 JSON 상태를 일치시킬 수 있습니다.
## 다음 챕터
Chapter 05에서는 User 도메인을 만들고 회원가입과 로그인을 구현합니다. 이 과정에서 `@Configuration`과 `@Bean`으로 외부 객체를 등록하고, Spring Security의 `PasswordEncoder`를 이용해 비밀번호를 단방향 변환한 뒤 검증합니다.
## 공식 참고 문서
- [Spring MVC Exception Handling](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html)
- [Spring MVC Controller Advice](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html)
- [Spring MVC Request Body와 Validation](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-methods/requestbody.html)
- [Spring Framework Bean Validation](https://docs.spring.io/spring-framework/reference/core/validation/beanvalidation.html)
- [Spring Transaction Rollback](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/rolling-back.html)
<page url="https://app.notion.com/p/3a26e559a650816fbcb3f1223b0872f2">제네릭·예외·enum 읽기</page>
