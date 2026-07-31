<!-- notion-page-id: 3a26e559a65081b892aed658e3e11a0f -->
<!-- source-title: 5️⃣ Chapter 05. 회원가입과 로그인 -->
지금까지 만든 API는 사용자를 구분하지 않습니다. 누구든 스터디와 Todo를 생성하고 수정할 수 있기 때문에 실제 서비스로 사용하기에는 문제가 있습니다.
그럼 먼저 사용자를 저장하고, 입력한 이메일과 비밀번호가 올바른지 확인하는 기능부터 만들어봅시다.
회원가입은 새로운 사용자 정보를 DB에 저장하는 기능이고, 로그인은 저장된 사용자 정보와 입력값이 일치하는지 확인하는 기능입니다.
이번 챕터에서는 JWT를 바로 붙이지 않습니다. 비밀번호 저장, `PasswordEncoder`, 이메일 중복 검사, 로그인 검증을 먼저 이해한 뒤 다음 챕터에서 로그인 결과를 토큰으로 이어가도록 합시다.
비밀번호는 DB에 그대로 저장하면 안 됩니다. 왜 원본을 저장하면 안 되는지, `encode()`와 `matches()`가 어떤 역할을 하는지 실제 DB 값을 보면서 확인합니다.
> 완성 결과는 [`chapter/05-auth-login`](https://github.com/DUCAMI-10th/studymate-sample/tree/chapter/05-auth-login) 브랜치에서 확인할 수 있습니다.
## 이번 챕터에서 만들 기능
<table header-row="true">
<tr>
<td>기능</td>
<td>메서드</td>
<td>경로</td>
<td>성공 상태</td>
</tr>
<tr>
<td>회원가입</td>
<td>`POST`</td>
<td>`/api/v1/users/signup`</td>
<td>`201 Created`</td>
</tr>
<tr>
<td>로그인</td>
<td>`POST`</td>
<td>`/api/v1/auth/login`</td>
<td>`200 OK`</td>
</tr>
</table>
<table header-row="true">
<tr>
<td>기능</td>
<td>수행하는 작업</td>
</tr>
<tr>
<td>회원가입</td>
<td>새로운 User를 생성하고 저장합니다.</td>
</tr>
<tr>
<td>로그인</td>
<td>기존 User를 조회하고 이메일·비밀번호를 검증합니다.</td>
</tr>
</table>
로그인에 성공해도 이번 Chapter에서는 서버가 로그인 상태를 다음 요청까지 기억하지 않습니다. Chapter 06에서 JWT를 발급해 이 문제를 해결합니다.
## 이번 챕터의 학습 순서
1. User 테이블을 설계합니다.
2. `UserRole` enum을 작성합니다.
3. `UserEntity`를 작성합니다.
4. `UserRepository`를 작성합니다.
5. `SignupRequest`와 `SignupResponse`를 작성합니다.
6. 평문 비밀번호 저장의 문제를 확인합니다.
7. `PasswordEncoder` Bean을 등록합니다.
8. `UserService.signup()`을 구현합니다.
9. `UserController.signup()`을 구현합니다.
10. DB에 저장된 값을 확인합니다.
11. `LoginRequest`를 작성합니다.
12. `AuthService.login()`을 구현합니다.
13. `AuthController.login()`을 구현합니다.
14. 정상 로그인과 실패 로그인을 비교합니다.
15. 다음 요청에서 사용자를 식별할 수 없는 문제를 확인합니다.
실제 개인 비밀번호를 실습 데이터로 사용하지 않습니다. `practice-password-123`처럼 교육용 가상 값을 사용합니다.
## User 도메인 설계
## User 테이블 설계
<table header-row="true">
<tr>
<td>id</td>
<td>name</td>
<td>email</td>
<td>password</td>
<td>role</td>
</tr>
<tr>
<td>1</td>
<td>홍길동</td>
<td>`study@example.com`</td>
<td>`$2a$10$...`</td>
<td>`USER`</td>
</tr>
</table>
<table header-row="true">
<tr>
<td>컬럼</td>
<td>의미</td>
</tr>
<tr>
<td>`id`</td>
<td>User 식별자</td>
</tr>
<tr>
<td>`name`</td>
<td>사용자 이름</td>
</tr>
<tr>
<td>`email`</td>
<td>로그인에 사용할 고유 이메일</td>
</tr>
<tr>
<td>`password`</td>
<td>원본이 아닌 비밀번호 해시</td>
</tr>
<tr>
<td>`role`</td>
<td>사용자 권한</td>
</tr>
</table>
## UserRole enum
```java
package com.ducami.studymate.domain.user.enums;

public enum UserRole {
    USER
}
```
현재는 일반 사용자만 있지만 문자열 대신 enum을 사용해 가능한 권한 값을 제한합니다.
현재는 `USER` 권한만 사용하지만, 이후 관리자 기능이 필요해지면 `ADMIN` 같은 값을 추가할 수 있습니다.
권한은 단순 화면 표시용 문자열이 아니라 Chapter 06에서 인가 판단에 사용됩니다.
## UserEntity 작성
```java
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
}
```
### 비밀번호 필드 이름에 대한 주의
DB 필드 이름이 `password`여도 저장하는 값은 원문이 아니라 해시 문자열이어야 합니다.
`request.password`에는 사용자가 보낸 원문이 들어 있고, `entity.password`에는 `PasswordEncoder`로 처리한 해시 문자열이 저장되어야 합니다.
더 명시적으로 `passwordHash` 같은 이름을 사용할 수도 있습니다. 현재 샘플은 기존 코드와 맞추되 의미를 구분합니다.
## 이메일 Unique 제약
```java
@Column(unique = true)
private String email;
```
DB가 동일 이메일의 중복 저장을 막습니다. 그러나 DB 제약 오류가 발생한 뒤 그대로 500을 반환하는 것보다 Service에서 먼저 존재 여부를 확인해 의미 있는 오류를 주는 편이 좋습니다.
<table header-row="true">
<tr>
<td>검증 위치</td>
<td>역할</td>
</tr>
<tr>
<td>Service 중복 검사</td>
<td>저장 전에 중복 여부를 확인해 사용자에게 명확한 오류를 제공합니다.</td>
</tr>
<tr>
<td>DB `unique` 제약</td>
<td>동시 요청 상황에서도 최종 데이터 무결성을 보호합니다.</td>
</tr>
</table>
Service의 사전 검사만으로 완벽하지 않습니다. 두 요청이 동시에 `existsByEmail() == false`를 확인할 수 있기 때문입니다. DB 제약이 마지막 보호 장치가 됩니다.
## Repository와 회원가입 DTO
## UserRepository 작성
```java
public interface UserRepository
        extends JpaRepository<UserEntity, Long> {

    boolean existsByEmail(String email);

    Optional<UserEntity> findByEmail(String email);
}
```
### 반환 타입 선택
`existsByEmail()`은 존재 여부만 필요하므로 `boolean`을 반환하고, `findByEmail()`은 실제 User 데이터가 필요하므로 `Optional<UserEntity>`를 반환합니다.
Spring Data JPA가 메서드 이름을 분석해 이메일 조건 쿼리를 생성합니다.
## SignupRequest 작성
```java
@Getter
@NoArgsConstructor
public class SignupRequest {

    @NotBlank(message = "이름은 필수입니다.")
    private String name;

    @NotBlank(message = "이메일은 필수입니다.")
    @Email(message = "올바른 이메일 형식이 아닙니다.")
    private String email;

    @NotBlank(message = "비밀번호는 필수입니다.")
    @Size(
            min = 8,
            message = "비밀번호는 8자 이상이어야 합니다."
    )
    private String password;
}
```
이 검증은 교육용 최소 기준입니다. 실제 서비스의 비밀번호 정책은 조직의 보안 요구에 맞춰 정해야 하며, 단순히 복잡한 문자 조합을 강제하는 것만으로 안전성이 완성되지는 않습니다.
## SignupResponse 작성
```java
@Getter
@RequiredArgsConstructor
public class SignupResponse {

    private final Long id;
    private final String name;
    private final String email;
    private final UserRole role;

    public static SignupResponse from(
            UserEntity user
    ) {
        return new SignupResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole()
        );
    }
}
```
응답에는 비밀번호가 없습니다.
DB에는 비밀번호 해시가 필요하지만, 클라이언트 응답에는 `id`, `name`, `email`, `role`만 공개합니다.
Entity를 그대로 응답하지 않는 가장 중요한 사례 중 하나입니다.
## 비밀번호를 안전하게 저장하기
## 평문 저장이 왜 위험한가
다음처럼 원본 비밀번호가 저장되면 DB가 노출될 때 즉시 읽을 수 있습니다.
예를 들어 DB에 `study@example.com | password123`처럼 원본 비밀번호가 저장되어 있다면, DB가 노출되는 순간 비밀번호를 그대로 읽을 수 있습니다.
사용자가 같은 비밀번호를 다른 서비스에도 사용했다면 피해가 확장될 수 있습니다. 비밀번호는 검증에 필요한 형태로 단방향 변환해 저장해야 합니다.
## 암호화와 비밀번호 해시 구분
<table header-row="true">
<tr>
<td>방식</td>
<td>특징</td>
</tr>
<tr>
<td>양방향 암호화</td>
<td>키가 있으면 원문으로 복호화할 수 있습니다.</td>
</tr>
<tr>
<td>비밀번호 해시</td>
<td>원문 복원이 목적이 아니며, 입력값이 저장된 값과 일치하는지 검증합니다.</td>
</tr>
</table>
Spring Security의 `PasswordEncoder`는 비밀번호 저장을 위한 단방향 변환 Interface입니다.
```java
passwordEncoder.encode(rawPassword);
passwordEncoder.matches(rawPassword, encodedPassword);
```
로그인에서 저장값을 복호화하지 않습니다.
## BCrypt의 특징
`BCryptPasswordEncoder`는 bcrypt 알고리즘을 사용합니다.
BCrypt는 원본 비밀번호에 무작위 Salt와 계산 비용을 적용해 저장용 해시 문자열을 만듭니다.
같은 비밀번호를 두 번 처리해도 무작위 Salt 때문에 결과가 달라질 수 있습니다.
같은 `practice-password-123`을 두 번 처리해도 `$2a$10$ABC...`, `$2a$10$XYZ...`처럼 서로 다른 해시가 만들어질 수 있습니다.
따라서 해시 문자열끼리 직접 같다고 비교하지 않습니다. `matches()`가 입력값과 저장된 해시의 정보를 이용해 검증합니다.
bcrypt는 무차별 대입 공격 비용을 높이기 위해 의도적으로 빠르지 않게 설계된 적응형 단방향 함수입니다. 비용 설정은 시스템 성능과 보안 요구를 측정해 조정할 수 있습니다.
## PasswordEncoder를 Bean으로 등록하기
## 왜 `new BCryptPasswordEncoder()`를 Service마다 쓰지 않는가
```java
public class UserService {
    private final PasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();
}
```
이렇게 작성하면 Service가 구현체 선택과 생성 책임까지 가집니다. AuthService에서도 별도로 생성하면 설정을 일관되게 관리하기 어렵습니다.
## PasswordConfig 작성
```java
@Configuration
public class PasswordConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
```
<table header-row="true">
<tr>
<td>요소</td>
<td>역할</td>
</tr>
<tr>
<td>`@Configuration`</td>
<td>이 클래스가 Bean 설정 정보를 제공한다는 뜻입니다.</td>
</tr>
<tr>
<td>`@Bean`</td>
<td>메서드가 반환한 객체를 Spring Container에 등록합니다.</td>
</tr>
<tr>
<td>`PasswordEncoder` 반환 타입</td>
<td>Service가 구체 클래스가 아닌 Interface에 의존하게 합니다.</td>
</tr>
<tr>
<td>`BCryptPasswordEncoder` 객체</td>
<td>현재 선택한 실제 구현체입니다.</td>
</tr>
</table>
Spring은 메서드 이름을 기본 Bean 이름으로 사용할 수 있습니다.
이 메서드가 등록하는 Bean의 타입은 `PasswordEncoder`이고, 기본 Bean 이름은 메서드 이름인 `passwordEncoder`입니다.
## Interface에 의존하기
```java
private final PasswordEncoder passwordEncoder;
```
Service는 `BCryptPasswordEncoder`의 세부 구현보다 `encode()`와 `matches()` 계약에 의존합니다.
`UserService`는 `PasswordEncoder` Interface를 사용하고, `PasswordConfig`가 실제 `BCryptPasswordEncoder` 구현체를 선택합니다.
구현체 선택과 사용 책임이 분리됩니다.
## 회원가입 구현
## UserEntity 정적 생성 메서드
```java
public static UserEntity signup(
        SignupRequest request,
        String encodedPassword
) {
    return new UserEntity(
            request.getName(),
            request.getEmail(),
            encodedPassword,
            UserRole.USER
    );
}
```
Study 생성에서는 단순 생성자를 사용했지만 여기서는 `signup()`이라는 이름을 사용합니다. 이유는 회원가입 시 기본 권한을 `USER`로 부여한다는 규칙이 들어 있기 때문입니다.
- **단순 Wrapper**
	- 불필요할 수 있음
- **`signup()`**
	- 회원가입이라는 의미
	- 기본 권한 USER 규칙 포함
## UserService.signup()
```java
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public SignupResponse signup(
            SignupRequest request
    ) {
        if (userRepository.existsByEmail(
                request.getEmail()
        )) {
            throw new EmailAlreadyExistsException();
        }

        String encodedPassword =
                passwordEncoder.encode(
                        request.getPassword()
                );

        UserEntity user = UserEntity.signup(
                request,
                encodedPassword
        );

        UserEntity savedUser =
                userRepository.save(user);

        return SignupResponse.from(savedUser);
    }
}
```
전체 흐름:
1. 이메일 중복 확인
2. 원본 비밀번호 encode
3. 기본 권한 USER로 Entity 생성
4. INSERT
5. 비밀번호를 제외한 Response DTO 반환
## UserController.signup()
```java
@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @PostMapping("/signup")
    public ResponseEntity<
            ApiResponse<SignupResponse>
    > signup(
            @RequestBody @Valid
            SignupRequest request
    ) {
        return ApiResponse.created(
                "회원가입에 성공했습니다.",
                userService.signup(request)
        );
    }
}
```
### 직접 확인
```java
POST /api/v1/users/signup
Content-Type: application/json
```
```json
{
  "name": "홍길동",
  "email": "study@example.com",
  "password": "practice-password-123"
}
```
DB에는 원본이 아니라 bcrypt 문자열이 저장되어야 합니다.
## 로그인 구현
## 로그인은 저장이 아니라 인증 검증
- **회원가입**
	- 계정 생성
	- INSERT
- **로그인**
	- 기존 계정 조회
	- 비밀번호 검증
	- 현재 요청의 사용자 확인
이번 Chapter에서 로그인 성공은 “입력한 자격 증명이 맞다”는 뜻일 뿐, 다음 요청까지 인증 상태를 유지하는 것은 아닙니다.
## LoginRequest 작성
```java
@Getter
@NoArgsConstructor
public class LoginRequest {

    @NotBlank(message = "이메일은 필수입니다.")
    @Email(message = "올바른 이메일 형식이 아닙니다.")
    private String email;

    @NotBlank(message = "비밀번호는 필수입니다.")
    private String password;
}
```
## Auth 도메인을 분리하는 이유
User 도메인은 회원가입을 통해 사용자 정보를 생성하고, 저장된 사용자 데이터를 관리합니다. 반면 Auth 도메인은 사용자가 입력한 이메일과 비밀번호를 검증하고, 이후 JWT와 같은 인증 수단을 발급하는 로그인 흐름을 담당합니다.
두 도메인을 나눈 이유는 사용자 데이터 자체를 관리하는 책임과 인증 과정을 처리하는 책임을 구분하기 위해서입니다. 현재는 코드의 규모가 크지 않아 하나의 도메인에 함께 둘 수도 있지만, 이후 JWT 발급과 인증 관련 기능이 추가되면 Auth 도메인의 역할이 더 분명해집니다.
현재는 코드가 작지만, Chapter 06에서 AuthService에 JWT 발급이 추가됩니다. 역할을 이름으로 구분해 두면 기능 확장을 따라가기 쉽습니다.
## AuthService.login()
```java
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserResponse login(LoginRequest request) {
        Optional<UserEntity> userOptional =
                userRepository.findByEmail(
                        request.getEmail()
                );

        if (userOptional.isEmpty()) {
            throw new InvalidCredentialsException();
        }

        UserEntity user = userOptional.get();

        boolean matches = passwordEncoder.matches(
                request.getPassword(),
                user.getPassword()
        );

        if (!matches) {
            throw new InvalidCredentialsException();
        }

        return UserResponse.from(user);
    }
}
```
처리 흐름:
1. email로 User 조회
2. 없음: 인증 실패
3. 있음: matches(raw, encoded)
4. 불일치: 인증 실패
5. 일치: 사용자 정보 반환
## 왜 같은 InvalidCredentialsException을 사용하는가
다음과 같이 자세히 구분하면 공격자가 가입된 이메일을 추측하는 데 도움이 될 수 있습니다.
- `"존재하지 않는 이메일입니다."`
- `"비밀번호가 틀렸습니다."`
외부 응답은 같은 메시지로 처리합니다.
- `"이메일 또는 비밀번호가 올바르지 않습니다."`
내부 로그와 외부 응답은 목적이 다를 수 있습니다. 외부에는 불필요한 계정 존재 정보를 노출하지 않습니다.
## AuthController.login()
```java
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<
            ApiResponse<UserResponse>
    > login(
            @RequestBody @Valid
            LoginRequest request
    ) {
        return ApiResponse.ok(
                "로그인에 성공했습니다.",
                authService.login(request)
        );
    }
}
```
이번에는 사용자 정보를 반환하지만 Chapter 06에서 `TokenResponse`로 바꿉니다.
## 로그인 이후 남는 문제
### HTTP 요청은 독립적이다
- **요청 1**
	- `POST /auth/login`
	- 로그인 성공
- **요청 2**
	- `POST /studies`
	- 이 요청을 누가 보냈는가?
두 번째 요청에 사용자 식별 정보가 없다면 서버는 첫 번째 요청과 같은 사용자인지 알 수 없습니다.
- **현재 해결한 것**
	- 한 번의 로그인 요청에서 자격 증명 확인
- **아직 해결하지 못한 것**
	- 이후 요청의 사용자 인증
	- API 접근 제어
	- Study 작성자 확인
Chapter 06에서는 로그인 성공 시 JWT Access Token을 발급하고 이후 요청 Header에서 검증합니다.
## 직접 확인하기
### 같은 비밀번호 두 번 encode
```java
String first = passwordEncoder.encode(
        "practice-password-123"
);
String second = passwordEncoder.encode(
        "practice-password-123"
);
```
문자열이 달라도 각각 `matches()`가 true인지 확인합니다.
### `equals()`와 `matches()` 비교
```plain text
rawPassword.equals(encodedPassword)
→ false

passwordEncoder.matches(raw, encoded)
→ true 가능
```
왜 문자열 직접 비교가 아닌지 설명합니다.
### 중복 회원가입
같은 이메일로 두 번 요청해 Service 예외와 DB unique 제약의 역할을 확인합니다.
### 동시성 생각하기
두 요청이 동시에 `existsByEmail() == false`를 확인한 상황을 그림으로 표현합니다. Service 사전 검사가 DB unique를 대체하지 못하는 이유를 설명합니다.
### 응답에 Entity 반환
임시로 UserEntity를 응답하려고 시도해 비밀번호 필드 노출 위험을 확인한 뒤 DTO로 되돌립니다.
### 로그인 세 경우
- 올바른 이메일 + 올바른 비밀번호
- 올바른 이메일 + 잘못된 비밀번호
- 존재하지 않는 이메일 + 임의 비밀번호
외부 실패 응답이 같은지 확인합니다.
## 학습 확인
- 회원가입과 로그인의 책임 차이를 설명할 수 있습니다.
- DB unique와 Service 중복 검사의 역할 차이를 설명할 수 있습니다.
- `@Configuration`과 `@Bean`이 PasswordEncoder 객체를 등록하는 과정을 설명할 수 있습니다.
- Service가 구현체가 아니라 PasswordEncoder Interface에 의존하는 이유를 설명할 수 있습니다.
- 비밀번호 해시를 복호화하지 않고 `matches()`로 검증하는 이유를 설명할 수 있습니다.
- 같은 비밀번호의 bcrypt 결과가 달라질 수 있는 이유를 설명할 수 있습니다.
- 사용자 응답에서 비밀번호를 제외해야 하는 이유를 설명할 수 있습니다.
- 로그인 성공만으로 다음 요청의 사용자를 알 수 없는 이유를 설명할 수 있습니다.
## 다음 챕터
Chapter 06에서는 인증과 인가를 구분하고, JWT 생성·검증, Servlet Filter, Spring Security Filter Chain, SecurityContext와 현재 사용자 주입을 학습합니다. Study와 Todo에 작성자를 연결하고 본인만 수정·삭제할 수 있게 만듭니다.
## 공식 참고 문서
- [Spring Security Password Storage](https://docs.spring.io/spring-security/reference/features/authentication/password-storage.html)
- [BCryptPasswordEncoder API](https://docs.spring.io/spring-security/site/docs/current/api/org/springframework/security/crypto/bcrypt/BCryptPasswordEncoder.html)
- [Spring Bean과 Configuration](https://docs.spring.io/spring-framework/reference/core/beans/java/basic-concepts.html)
- [Spring Data Query Methods](https://docs.spring.io/spring-data/commons/reference/repositories/query-methods.html)
- [Spring Data JPA Transactionality](https://docs.spring.io/spring-data/jpa/reference/jpa/transactions.html)
