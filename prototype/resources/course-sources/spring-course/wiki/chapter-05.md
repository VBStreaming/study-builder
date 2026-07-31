# Chapter 05. 회원가입과 로그인

지금까지 만든 API는 요청한 사용자를 구분하지 않습니다. 누구든 Study와 Todo를 만들고 수정할 수 있으므로 실제 서비스로 사용하기 어렵습니다. 먼저 User를 저장하고 입력한 이메일과 비밀번호가 올바른지 확인하는 기능을 구현합니다.

이번 Chapter에서는 JWT를 발급하지 않습니다. 비밀번호 저장 방식, 이메일 중복 검사와 로그인 검증을 먼저 이해한 뒤 Chapter 06에서 인증 정보를 다음 요청으로 전달합니다.

## 학습 목표

- User Entity와 Repository를 설계합니다.
- 비밀번호를 원문이 아닌 BCrypt 해시로 저장합니다.
- 회원가입과 로그인 검증을 서로 다른 Service 책임으로 분리합니다.
- Service의 사전 검증과 DB 제약을 함께 사용합니다.

## 05-1. 이번 Chapter의 API

| 기능 | 메서드 | 경로 | 정상 상태 |
| --- | --- | --- | --- |
| 회원가입 | `POST` | `/api/v1/users/signup` | `201 Created` |
| 로그인 | `POST` | `/api/v1/auth/login` | `200 OK` |

회원가입은 새로운 User를 DB에 저장합니다. 로그인은 저장된 User를 조회해 이메일과 비밀번호를 검증합니다.

이번 Chapter에서 로그인에 성공하더라도 서버는 다음 요청까지 로그인 상태를 기억하지 않습니다. Chapter 06에서 Access Token을 발급해 해결합니다.

## 05-2. 비밀번호 처리 의존성 추가

전체 Spring Security 필터를 아직 활성화하지 않고 비밀번호 처리 기능만 사용합니다.

```groovy
dependencies {
    implementation 'org.springframework.security:spring-security-crypto'
}
```

`spring-security-crypto`는 `PasswordEncoder`와 BCrypt 구현을 제공합니다. 웹 보안 자동 구성을 함께 켜지 않으므로 기존 API가 갑자기 로그인 화면이나 `401` 응답으로 막히지 않습니다.

Chapter 06에서 `spring-boot-starter-security`를 추가해 Security Filter Chain을 구성합니다.

## 05-3. User 테이블 설계

| id | name | email | password | role |
| ---: | --- | --- | --- | --- |
| 1 | 홍길동 | `study@example.com` | `$2a$10$...` | `USER` |

| 컬럼 | 의미 |
| --- | --- |
| `id` | User 식별자 |
| `name` | 사용자 이름 |
| `email` | 로그인에 사용할 고유 이메일 |
| `password` | 원문이 아닌 비밀번호 해시 |
| `role` | 사용자 권한 |

필드 이름이 `password`여도 저장되는 값은 원문이 아니라 해시여야 합니다. 더 명시적으로 `passwordHash`라는 이름을 사용할 수도 있습니다. 어떤 이름을 사용하든 Request의 원문과 Entity의 저장값을 구분합니다.

## 05-4. UserRole enum

```text
src/main/java/com/ducami/studymate/domain/user/enums/UserRole.java
```

```java
package com.ducami.studymate.domain.user.enums;

public enum UserRole {
    USER
}
```

현재는 일반 사용자만 있지만 문자열 대신 enum을 사용해 가능한 권한 값을 제한합니다. Chapter 06에서는 이 값이 단순 표시용이 아니라 인가 판단에 사용됩니다.

## 05-5. UserEntity 작성

```text
src/main/java/com/ducami/studymate/domain/user/entity/UserEntity.java
```

```java
package com.ducami.studymate.domain.user.entity;

import com.ducami.studymate.domain.user.enums.UserRole;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Getter
@Entity
@Table(name = "tb_users")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class UserEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 50)
    private String name;

    @Column(
            nullable = false,
            unique = true,
            length = 100
    )
    private String email;

    @Column(nullable = false)
    private String password;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private UserRole role;

    private UserEntity(
            String name,
            String email,
            String password,
            UserRole role
    ) {
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
    }

    public static UserEntity create(
            String name,
            String email,
            String encodedPassword
    ) {
        return new UserEntity(
                name,
                email,
                encodedPassword,
                UserRole.USER
        );
    }
}
```

응답이나 로그에서 `password` 필드를 출력하지 않습니다. Entity를 그대로 API 응답으로 반환하지 않는 가장 중요한 사례 중 하나입니다.

## 05-6. 이메일 Unique 제약

```java
@Column(nullable = false, unique = true)
private String email;
```

DB의 Unique 제약은 같은 이메일이 중복 저장되는 것을 최종적으로 막습니다. Service에서도 저장 전에 중복을 검사해 사용자에게 이해하기 쉬운 오류를 반환합니다.

| 검증 | 역할 |
| --- | --- |
| Service의 `existsByEmail()` | 저장 전에 중복을 확인하고 도메인 오류 제공 |
| DB Unique 제약 | 동시에 들어온 요청에서도 최종 무결성 보호 |

Service 검사만으로는 완전하지 않습니다. 두 요청이 동시에 중복이 없다고 확인한 뒤 저장을 시도할 수 있기 때문입니다. DB 제약이 마지막 보호 장치가 됩니다.

## 05-7. UserRepository 작성

```text
src/main/java/com/ducami/studymate/domain/user/repository/UserRepository.java
```

```java
package com.ducami.studymate.domain.user.repository;

import com.ducami.studymate.domain.user.entity.UserEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository
        extends JpaRepository<UserEntity, Long> {

    boolean existsByEmail(String email);

    Optional<UserEntity> findByEmail(String email);
}
```

존재 여부만 필요할 때는 `boolean`, 실제 User 데이터가 필요할 때는 `Optional<UserEntity>`를 반환합니다. Spring Data JPA가 메서드 이름을 분석해 이메일 조건 Query를 만듭니다.

## 05-8. 회원가입 DTO

```text
src/main/java/com/ducami/studymate/domain/user/dto/request/SignupRequest.java
```

```java
package com.ducami.studymate.domain.user.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SignupRequest(
        @NotBlank(message = "이름은 필수입니다.")
        @Size(max = 50, message = "이름은 50자 이하여야 합니다.")
        String name,

        @NotBlank(message = "이메일은 필수입니다.")
        @Email(message = "올바른 이메일 형식이 아닙니다.")
        String email,

        @NotBlank(message = "비밀번호는 필수입니다.")
        @Size(min = 8, max = 100,
                message = "비밀번호는 8자 이상 100자 이하여야 합니다.")
        String password
) {
}
```

이 검증은 교육용 최소 기준입니다. 실제 서비스의 비밀번호 정책은 조직의 보안 요구와 사용자 경험을 함께 고려해 정해야 합니다.

응답 DTO에는 비밀번호를 넣지 않습니다.

```java
package com.ducami.studymate.domain.user.dto.response;

import com.ducami.studymate.domain.user.entity.UserEntity;
import com.ducami.studymate.domain.user.enums.UserRole;

public record SignupResponse(
        Long id,
        String name,
        String email,
        UserRole role
) {
    public static SignupResponse from(UserEntity user) {
        return new SignupResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );
    }
}
```

## 05-9. 비밀번호를 원문으로 저장하면 안 되는 이유

DB에 원문 비밀번호가 저장되면 DB가 노출되는 순간 사용자의 비밀번호를 그대로 읽을 수 있습니다. 같은 비밀번호를 다른 서비스에서도 사용했다면 피해가 확장될 수 있습니다.

비밀번호 저장에서는 복호화가 목적이 아닙니다. 로그인 때 입력한 값이 저장된 값과 일치하는지 확인할 수 있으면 됩니다.

| 방식 | 특징 |
| --- | --- |
| 양방향 암호화 | 키가 있으면 원문으로 복호화 가능 |
| 비밀번호 해시 | 원문 복원보다 입력값 검증이 목적 |

`PasswordEncoder`는 비밀번호 저장을 위한 단방향 처리 Interface입니다.

```java
passwordEncoder.encode(rawPassword);
passwordEncoder.matches(rawPassword, encodedPassword);
```

로그인에서 저장된 해시를 복호화하지 않습니다.

## 05-10. BCrypt의 특징

`BCryptPasswordEncoder`는 무작위 Salt와 계산 비용을 적용해 저장용 해시를 만듭니다. 같은 원문을 두 번 `encode()`해도 결과 문자열이 달라질 수 있습니다.

```text
practice-password-123
→ $2a$10$ABC...

practice-password-123
→ $2a$10$XYZ...
```

따라서 두 해시 문자열을 직접 비교하지 않습니다. `matches()`가 입력값과 저장된 해시 정보를 사용해 검증합니다.

실습에는 실제 개인 비밀번호를 사용하지 않습니다. `practice-password-123`처럼 교육용 가상 값을 사용합니다.

## 05-11. PasswordEncoder Bean 등록

```text
src/main/java/com/ducami/studymate/global/config/PasswordConfig.java
```

```java
package com.ducami.studymate.global.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class PasswordConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
```

Service가 `new BCryptPasswordEncoder()`로 구현체를 직접 만들지 않고 `PasswordEncoder` Interface를 주입받습니다.

```java
private final PasswordEncoder passwordEncoder;
```

어떤 구현체를 사용할지는 설정이 결정하고, Service는 `encode()`와 `matches()`라는 계약에 의존합니다.

## 05-12. User 상태 코드와 예외

Chapter 04의 구조를 이어 사용합니다.

```java
@Getter
@RequiredArgsConstructor
public enum UserStatusCode implements StatusCode {

    EMAIL_ALREADY_EXISTS(
            HttpStatus.CONFLICT,
            "USER_409",
            "이미 사용 중인 이메일입니다."
    ),
    USER_NOT_FOUND(
            HttpStatus.NOT_FOUND,
            "USER_404",
            "사용자를 찾을 수 없습니다."
    ),
    INVALID_CREDENTIALS(
            HttpStatus.UNAUTHORIZED,
            "AUTH_401",
            "이메일 또는 비밀번호가 올바르지 않습니다."
    );

    private final HttpStatus httpStatus;
    private final String code;
    private final String message;
}
```

로그인 실패에서 이메일 존재 여부와 비밀번호 오류를 서로 다른 메시지로 공개하면 계정 존재 여부를 추측하는 데 이용될 수 있습니다. 외부 응답은 같은 `INVALID_CREDENTIALS`로 처리하고, 내부 로그는 민감 정보가 노출되지 않는 범위에서 원인을 구분할 수 있습니다.

## 05-13. 회원가입 Service

```text
src/main/java/com/ducami/studymate/domain/user/service/UserService.java
```

```java
package com.ducami.studymate.domain.user.service;

import com.ducami.studymate.domain.user.dto.request.SignupRequest;
import com.ducami.studymate.domain.user.dto.response.SignupResponse;
import com.ducami.studymate.domain.user.entity.UserEntity;
import com.ducami.studymate.domain.user.exception.EmailAlreadyExistsException;
import com.ducami.studymate.domain.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public SignupResponse signup(SignupRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new EmailAlreadyExistsException();
        }

        String encodedPassword = passwordEncoder.encode(
                request.password()
        );

        UserEntity user = UserEntity.create(
                request.name(),
                request.email(),
                encodedPassword
        );

        return SignupResponse.from(userRepository.save(user));
    }
}
```

원문 비밀번호는 Request를 처리하는 동안만 사용하고, Entity에는 `encodedPassword`를 전달합니다.

## 05-14. 회원가입 Controller

```java
@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @PostMapping("/signup")
    public ResponseEntity<ApiResponse<SignupResponse>> signup(
            @Valid @RequestBody SignupRequest request
    ) {
        SignupResponse data = userService.signup(request);

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.success(
                        HttpStatus.CREATED.value(),
                        "회원가입에 성공했습니다.",
                        data
                ));
    }
}
```

DB를 직접 확인했을 때 `password` 컬럼에 원문이 아니라 BCrypt 해시가 저장되어야 합니다.

## 05-15. 로그인 요청 DTO

```text
src/main/java/com/ducami/studymate/domain/auth/dto/request/LoginRequest.java
```

```java
package com.ducami.studymate.domain.auth.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank(message = "이메일은 필수입니다.")
        @Email(message = "올바른 이메일 형식이 아닙니다.")
        String email,

        @NotBlank(message = "비밀번호는 필수입니다.")
        String password
) {
}
```

이번 Chapter의 로그인 응답은 검증 성공 여부를 확인할 최소 정보만 반환합니다. Chapter 06에서 Access Token 응답으로 교체합니다.

```java
public record LoginResponse(
        Long userId,
        String name,
        String email,
        UserRole role
) {
    public static LoginResponse from(UserEntity user) {
        return new LoginResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );
    }
}
```

## 05-16. AuthService 로그인 검증

```text
src/main/java/com/ducami/studymate/domain/auth/service/AuthService.java
```

```java
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public LoginResponse login(LoginRequest request) {
        UserEntity user = userRepository.findByEmail(request.email())
                .orElseThrow(InvalidCredentialsException::new);

        if (!passwordEncoder.matches(
                request.password(),
                user.getPassword()
        )) {
            throw new InvalidCredentialsException();
        }

        return LoginResponse.from(user);
    }
}
```

로그인 순서는 다음과 같습니다.

```text
이메일로 User 조회
→ User가 없으면 인증 실패
→ matches(입력 원문, 저장 해시)
→ 일치하지 않으면 인증 실패
→ 일치하면 로그인 성공 응답
```

## 05-17. AuthController 연결

```java
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginResponse>> login(
            @Valid @RequestBody LoginRequest request
    ) {
        LoginResponse data = authService.login(request);

        return ResponseEntity.ok(ApiResponse.success(
                HttpStatus.OK.value(),
                "로그인 정보가 확인되었습니다.",
                data
        ));
    }
}
```

로그인 성공 후 다음 요청에서 사용자를 식별할 방법은 아직 없습니다. 이 한계를 직접 확인한 뒤 Token을 추가합니다.

## 직접 확인하기

1. 교육용 이메일과 비밀번호로 회원가입합니다.
2. DB의 비밀번호가 원문과 다른 해시인지 확인합니다.
3. 같은 비밀번호로 사용자를 두 명 만들고 해시 문자열이 다른지 확인합니다.
4. `matches()`로 두 사용자의 로그인이 정상 처리되는지 확인합니다.
5. 같은 이메일로 다시 가입하면 `409 USER_409`가 반환되는지 확인합니다.
6. 없는 이메일과 잘못된 비밀번호 모두 `401 AUTH_401`로 처리되는지 확인합니다.
7. 로그인 성공 후 별도 인증 정보 없이 Study 생성 요청을 보냈을 때 서버가 요청자를 알 수 없는 문제를 정리합니다.

```bash
./gradlew test --tests '*AuthControllerTest'
```

## 학습 확인

- 비밀번호를 DB에 원문으로 저장하면 어떤 문제가 생기나요?
- BCrypt 해시 문자열끼리 직접 비교하지 않고 `matches()`를 사용하는 이유는 무엇인가요?
- Service 중복 검사와 DB Unique 제약이 각각 필요한 이유를 설명할 수 있나요?
- 로그인 요청이 성공해도 다음 HTTP 요청의 사용자를 자동으로 알 수 없는 이유는 무엇인가요?

## 다음 Chapter

다음 Chapter에서는 로그인 성공 시 JWT Access Token을 발급하고, 클라이언트가 이후 요청마다 `Authorization` Header로 전달하도록 구성합니다.

## 공식 참고 문서

- [Spring Security Password Storage](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)
- [Spring Security PasswordEncoder](https://docs.spring.io/spring-security/reference/servlet/authentication/passwords/index.html)
- [Spring Data JPA Query Methods](https://docs.spring.io/spring-data/jpa/reference/repositories/query-methods-details.html)
