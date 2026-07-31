# Chapter 04. 공통 응답과 전역 예외 처리

Chapter 03까지 진행하면 Study와 Todo 기능은 동작하지만 API마다 성공 응답의 모양이 다르고, 존재하지 않는 데이터를 조회했을 때 정리되지 않은 예외가 반환됩니다. 이번 Chapter에서는 오류를 Java 타입으로 표현하고 Spring MVC의 전역 예외 처리 기능을 이용해 일관된 HTTP 응답으로 변환합니다.

## 학습 목표

- 도메인별 오류를 사용자 정의 예외로 표현합니다.
- 상태 코드 정보를 공통 Interface와 enum으로 관리합니다.
- `ApiResponse<T>`와 `ErrorResponse`를 작성합니다.
- `@RestControllerAdvice`에서 도메인 예외와 Validation 오류를 처리합니다.

## 04-1. 현재 코드의 문제

### 성공 응답 모양이 다릅니다

| API | 현재 형태 |
| --- | --- |
| 목록 조회 | DTO 배열 |
| 상세 조회 | DTO 객체 |
| 생성 | Body 없는 `201 Created` |
| 수정·삭제 | Body 없는 `204 No Content` |

HTTP 관점에서 모두 가능한 응답입니다. 다만 StudyMate에서는 클라이언트가 상태, 메시지와 데이터를 같은 구조로 읽도록 공통 응답을 적용합니다.

### 예외 타입이 의미를 충분히 표현하지 못합니다

```java
throw new IllegalArgumentException(
        "스터디가 존재하지 않습니다."
);
```

문자열을 읽기 전에는 어떤 도메인의 어떤 문제인지 드러나지 않습니다.

```java
throw new StudyNotFoundException();
```

사용자 정의 타입은 이름 자체로 실패 상황을 표현합니다.

### Java 예외와 HTTP 상태가 연결되지 않습니다

`IllegalArgumentException`을 던졌다고 자동으로 `404 Not Found`가 되지는 않습니다. 예외를 어떤 HTTP 상태와 JSON으로 변환할지 별도 규칙이 필요합니다.

### Controller마다 try-catch가 반복될 수 있습니다

```java
try {
    return ResponseEntity.ok(studyService.findById(id));
} catch (StudyNotFoundException exception) {
    return ResponseEntity.notFound().build();
}
```

이 코드를 모든 Controller에 반복하면 정상 요청 처리와 오류 변환 코드가 섞입니다. Spring MVC의 공통 예외 처리 기능으로 분리합니다.

## 04-2. 패키지 구조

공통 코드는 `global` 아래에 둡니다.

```text
com.ducami.studymate.global
├── exception
│   ├── ApplicationException.java
│   ├── GlobalExceptionHandler.java
│   └── StatusCode.java
└── response
    ├── ApiResponse.java
    └── ErrorResponse.java
```

도메인 상태 코드와 예외는 해당 도메인 패키지에 둡니다.

```text
com.ducami.studymate.domain.study
└── exception
    ├── StudyNotFoundException.java
    └── StudyStatusCode.java
```

## 04-3. 상태 정보의 공통 계약

```text
src/main/java/com/ducami/studymate/global/exception/StatusCode.java
```

```java
package com.ducami.studymate.global.exception;

import org.springframework.http.HttpStatus;

public interface StatusCode {

    HttpStatus getHttpStatus();

    String getCode();

    String getMessage();
}
```

Study, Todo와 User 오류가 서로 다른 enum에 있어도 Handler는 `StatusCode` 타입으로 같은 메서드를 호출할 수 있습니다.

Interface는 구체적으로 값을 어떻게 보관할지 정하지 않습니다. 각 상태 코드 타입이 HTTP 상태, 애플리케이션 코드와 메시지를 제공해야 한다는 계약을 정의합니다.

## 04-4. StudyStatusCode 작성

```java
package com.ducami.studymate.domain.study.exception;

import com.ducami.studymate.global.exception.StatusCode;
import lombok.Getter;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;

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

| 정보 | 값 |
| --- | --- |
| HTTP 상태 | `404 Not Found` |
| 애플리케이션 코드 | `STUDY_404` |
| 사용자 메시지 | `스터디를 찾을 수 없습니다.` |

`STUDY_404`는 HTTP 표준 상태 코드가 아닙니다. StudyMate가 오류 종류를 안정적으로 구분하기 위해 정의한 식별자입니다. 클라이언트는 변경될 수 있는 메시지 문자열보다 오류 코드를 기준으로 처리할 수 있습니다.

Todo도 같은 구조로 작성합니다.

```java
@Getter
@RequiredArgsConstructor
public enum TodoStatusCode implements StatusCode {

    TODO_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "TODO_404",
            "할 일을 찾을 수 없습니다."
    );

    private final HttpStatus httpStatus;
    private final String code;
    private final String message;
}
```

## 04-5. ApplicationException 작성

```text
src/main/java/com/ducami/studymate/global/exception/ApplicationException.java
```

```java
package com.ducami.studymate.global.exception;

import lombok.Getter;

@Getter
public class ApplicationException extends RuntimeException {

    private final StatusCode statusCode;

    public ApplicationException(StatusCode statusCode) {
        super(statusCode.getMessage());
        this.statusCode = statusCode;
    }
}
```

모든 도메인 예외가 공통 상태 정보를 갖도록 합니다.

```text
RuntimeException
└── ApplicationException
    ├── StudyNotFoundException
    ├── TodoNotFoundException
    └── EmailAlreadyExistsException
```

Spring의 일반적인 트랜잭션 기본 규칙에서는 `RuntimeException` 계열이 메서드 밖으로 전파되면 Rollback 대상이 됩니다. 예외를 HTTP로 변환하는 것과 트랜잭션 Rollback은 서로 다른 기능이지만, 같은 예외가 두 흐름에 영향을 줄 수 있습니다.

## 04-6. 도메인 예외 작성

```java
package com.ducami.studymate.domain.study.exception;

import com.ducami.studymate.global.exception.ApplicationException;

public class StudyNotFoundException
        extends ApplicationException {

    public StudyNotFoundException() {
        super(StudyStatusCode.STUDY_NOT_FOUND);
    }
}
```

Todo 예외도 작성합니다.

```java
public class TodoNotFoundException
        extends ApplicationException {

    public TodoNotFoundException() {
        super(TodoStatusCode.TODO_NOT_FOUND);
    }
}
```

Service의 기존 예외를 교체합니다.

```java
private StudyEntity getStudy(Long id) {
    return studyRepository.findById(id)
            .orElseThrow(StudyNotFoundException::new);
}
```

```java
private TodoEntity getTodo(Long studyId, Long todoId) {
    return todoRepository.findByIdAndStudyId(todoId, studyId)
            .orElseThrow(TodoNotFoundException::new);
}
```

예외 타입이 도메인 언어가 됩니다.

## 04-7. ErrorResponse 작성

```text
src/main/java/com/ducami/studymate/global/response/ErrorResponse.java
```

```java
package com.ducami.studymate.global.response;

import com.ducami.studymate.global.exception.StatusCode;
import java.time.LocalDateTime;
import java.util.Map;

public record ErrorResponse(
        String code,
        String message,
        Map<String, String> details,
        LocalDateTime timestamp
) {
    public static ErrorResponse from(StatusCode statusCode) {
        return new ErrorResponse(
                statusCode.getCode(),
                statusCode.getMessage(),
                null,
                LocalDateTime.now()
        );
    }

    public static ErrorResponse validation(
            String code,
            String message,
            Map<String, String> details
    ) {
        return new ErrorResponse(
                code,
                message,
                details,
                LocalDateTime.now()
        );
    }
}
```

오류 응답 예시는 다음과 같습니다.

```json
{
  "code": "STUDY_404",
  "message": "스터디를 찾을 수 없습니다.",
  "details": null,
  "timestamp": "2026-07-31T09:30:00"
}
```

| 필드 | 역할 |
| --- | --- |
| `code` | 프로그램이 오류 종류를 구분하는 값 |
| `message` | 사용자가 읽을 설명 |
| `details` | 필드별 Validation 오류 같은 추가 정보 |
| `timestamp` | 응답이 만들어진 시각 |

## 04-8. 공통 성공 응답

```text
src/main/java/com/ducami/studymate/global/response/ApiResponse.java
```

```java
package com.ducami.studymate.global.response;

public record ApiResponse<T>(
        int status,
        String message,
        T data
) {
    public static <T> ApiResponse<T> success(
            int status,
            String message,
            T data
    ) {
        return new ApiResponse<>(status, message, data);
    }
}
```

`T`는 API마다 달라지는 데이터 타입을 대신합니다.

| 타입 | `data`에 들어가는 값 |
| --- | --- |
| `ApiResponse<StudyResponse>` | Study 상세 DTO |
| `ApiResponse<List<StudySummaryResponse>>` | Study 목록 |
| `ApiResponse<Long>` | 생성된 ID |
| `ApiResponse<Void>` | 데이터 없는 성공 응답 |

중첩 제네릭은 안쪽부터 읽습니다.

```java
ResponseEntity<ApiResponse<List<StudySummaryResponse>>>
```

1. `List<StudySummaryResponse>`는 Study 요약 DTO 목록입니다.
2. `ApiResponse<...>`는 그 목록을 `data`로 갖습니다.
3. `ResponseEntity<...>`는 공통 응답을 HTTP Body에 담습니다.

## 04-9. 전역 예외 처리 흐름

Controller나 Service에서 예외가 밖으로 전달되면 Spring MVC의 예외 해결 과정이 시작됩니다.

```text
Service에서 StudyNotFoundException 발생
→ Controller 호출 흐름 밖으로 전파
→ DispatcherServlet이 예외 처리기 탐색
→ @ExceptionHandler(ApplicationException.class) 선택
→ ErrorResponse 생성
→ 404 JSON 응답
```

`@RestControllerAdvice`는 여러 Controller에 공통 적용되는 Advice와 반환값을 HTTP Body로 직렬화하는 기능을 함께 제공합니다.

## 04-10. GlobalExceptionHandler 작성

```text
src/main/java/com/ducami/studymate/global/exception/GlobalExceptionHandler.java
```

```java
package com.ducami.studymate.global.exception;

import com.ducami.studymate.global.response.ErrorResponse;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.context.support.DefaultMessageSourceResolvable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ApplicationException.class)
    public ResponseEntity<ErrorResponse> handleApplicationException(
            ApplicationException exception
    ) {
        StatusCode statusCode = exception.getStatusCode();

        return ResponseEntity
                .status(statusCode.getHttpStatus())
                .body(ErrorResponse.from(statusCode));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(
            MethodArgumentNotValidException exception
    ) {
        Map<String, String> details = new LinkedHashMap<>();

        exception.getBindingResult()
                .getFieldErrors()
                .forEach(error -> details.putIfAbsent(
                        error.getField(),
                        error.getDefaultMessage()
                ));

        ErrorResponse response = ErrorResponse.validation(
                "GLOBAL_400",
                "요청값이 올바르지 않습니다.",
                details
        );

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(response);
    }
}
```

`LinkedHashMap`은 입력 순서를 유지합니다. 같은 필드에 여러 제약이 실패할 수 있으므로 `putIfAbsent()`로 첫 번째 메시지만 남기는 정책을 사용했습니다. 어떤 메시지를 우선할지는 프로젝트 정책으로 정합니다.

## 04-11. 성공 응답 적용

목록 조회 예시입니다.

```java
@GetMapping
public ResponseEntity<ApiResponse<List<StudySummaryResponse>>> findAll() {
    List<StudySummaryResponse> studies = studyService.findAll();

    ApiResponse<List<StudySummaryResponse>> response =
            ApiResponse.success(
                    HttpStatus.OK.value(),
                    "스터디 목록을 조회했습니다.",
                    studies
            );

    return ResponseEntity.ok(response);
}
```

생성 응답은 ID를 포함할 수 있습니다.

```java
@PostMapping
public ResponseEntity<ApiResponse<Long>> create(
        @Valid @RequestBody CreateStudyRequest request
) {
    Long studyId = studyService.create(request);

    ApiResponse<Long> response = ApiResponse.success(
            HttpStatus.CREATED.value(),
            "스터디를 생성했습니다.",
            studyId
    );

    return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(response);
}
```

수정과 삭제에 공통 Body를 반드시 붙여야 하는 것은 아닙니다. `204 No Content`는 Body를 보내지 않는 상태 코드이므로, 공통 성공 Body 정책을 사용한다면 `200 OK`로 바꾸거나 `204`를 유지하고 Body를 비우는 식으로 규칙을 일관되게 정합니다.

이 과정에서는 조회와 생성에 공통 응답을 적용하고, 수정·삭제는 `204`를 유지하는 방식도 가능합니다. 중요한 것은 문서와 실제 응답이 일치하는 것입니다.

## 04-12. 정상·실패 응답 비교

정상 상세 조회 예시입니다.

```json
{
  "status": 200,
  "message": "스터디를 조회했습니다.",
  "data": {
    "id": 1,
    "title": "Spring Boot 스터디",
    "content": "매주 월요일 진행"
  }
}
```

없는 Study 조회 예시입니다.

```json
{
  "code": "STUDY_404",
  "message": "스터디를 찾을 수 없습니다.",
  "details": null,
  "timestamp": "2026-07-31T09:30:00"
}
```

Validation 실패 예시입니다.

```json
{
  "code": "GLOBAL_400",
  "message": "요청값이 올바르지 않습니다.",
  "details": {
    "title": "제목은 필수입니다."
  },
  "timestamp": "2026-07-31T09:31:00"
}
```

## 직접 확인하기

다음 테스트를 작성합니다.

1. 없는 Study를 조회하면 `404`와 `STUDY_404`가 반환됩니다.
2. 없는 Todo를 조회하면 `404`와 `TODO_404`가 반환됩니다.
3. 공백 제목을 보내면 `400`과 `details.title`이 반환됩니다.
4. 목록 조회의 성공 응답에 `status`, `message`, `data`가 존재합니다.
5. Controller 코드에 도메인별 try-catch가 반복되지 않습니다.

```bash
./gradlew test --tests '*GlobalExceptionHandlerTest'
```

## 학습 확인

- 사용자 정의 예외가 문자열 메시지만 있는 예외보다 의미를 잘 표현하는 이유는 무엇인가요?
- `StatusCode` Interface가 여러 도메인 enum을 같은 방식으로 읽게 하는 원리를 설명할 수 있나요?
- `ApiResponse<T>`에서 `T`가 어떤 역할을 하나요?
- `@RestControllerAdvice`가 Controller 밖의 예외를 HTTP 응답으로 바꾸는 흐름을 설명할 수 있나요?

## 다음 Chapter

다음 Chapter에서는 User를 저장하고, 비밀번호를 원문이 아닌 해시로 보관한 뒤 이메일과 비밀번호를 검증하는 회원가입·로그인 기능을 구현합니다.

## 공식 참고 문서

- [Spring MVC Controller Advice](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-advice.html)
- [Spring MVC Exception Handler](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-exceptionhandler.html)
- [Spring MVC Validation](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-controller/ann-validation.html)
- [Oracle Generic Types](https://docs.oracle.com/javase/tutorial/java/generics/types.html)
