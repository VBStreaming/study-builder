# Chapter 06. JWT와 Spring Security

Chapter 05에서는 한 번의 로그인 요청 안에서 이메일과 비밀번호를 검증했습니다. 그러나 다음 요청이 들어오면 서버는 그 요청을 보낸 사람이 방금 로그인한 사용자와 같은 사람인지 알 수 없습니다.

HTTP 요청은 각각 독립적입니다. 이번 Chapter에서는 로그인 성공 시 JWT Access Token을 발급하고, 이후 요청마다 Token을 검증해 현재 사용자의 인증 정보를 만듭니다. 그다음 Study 작성자와 Todo 작성자를 기준으로 수정·삭제 권한을 확인합니다.

## 학습 목표

- 인증과 인가를 구분합니다.
- JWT Access Token을 생성하고 검증합니다.
- Security Filter Chain에서 매 요청의 사용자를 인증합니다.
- `SecurityContext`와 `@AuthenticationPrincipal`을 연결합니다.
- 작성자가 아닌 사용자의 변경 요청을 `403 Forbidden`으로 차단합니다.

## 06-1. 인증과 인가

### 인증, Authentication

요청한 사용자가 누구인지 확인합니다. 이메일·비밀번호 검증, JWT 서명과 만료 검증, Token의 사용자 ID로 User를 조회하는 과정이 포함됩니다.

### 인가, Authorization

인증된 사용자가 요청한 작업을 수행할 권한이 있는지 판단합니다. 로그인한 사용자인지, 해당 Study의 작성자인지, 관리자 권한이 있는지 확인합니다.

```text
JWT로 사용자 1임을 확인
→ 인증

Study 10의 owner도 사용자 1인지 확인
→ 인가
```

인증에 성공했다고 모든 리소스를 수정할 수 있는 것은 아닙니다.

## 06-2. 의존성 추가

Chapter 05의 `spring-security-crypto` 대신 전체 Security Starter를 사용합니다.

```groovy
dependencies {
    implementation 'org.springframework.boot:spring-boot-starter-security'
    testImplementation 'org.springframework.security:spring-security-test'

    implementation 'io.jsonwebtoken:jjwt-api:0.12.6'
    runtimeOnly 'io.jsonwebtoken:jjwt-impl:0.12.6'
    runtimeOnly 'io.jsonwebtoken:jjwt-jackson:0.12.6'
}
```

| 의존성 | 역할 |
| --- | --- |
| `spring-boot-starter-security` | Security Filter Chain과 인증·인가 기반 |
| `spring-security-test` | 인증된 사용자 요청 테스트 지원 |
| `jjwt-api` | 코드에서 사용하는 JWT 공개 API |
| `jjwt-impl` | 실행 시 실제 구현 |
| `jjwt-jackson` | JSON Claim 직렬화와 역직렬화 |

전체 의존성은 다음 명령으로 확인할 수 있습니다.

```bash
./gradlew dependencies --configuration runtimeClasspath
```

## 06-3. JWT 설정

`application.yaml`에 설정을 추가합니다.

```yaml
jwt:
  issuer: studymate
  secret: ${JWT_SECRET}
  access-token-expiration: 1800000
```

| 설정 | 의미 |
| --- | --- |
| `issuer` | Token 발급자 |
| `secret` | 서명 생성과 검증에 사용할 키 재료 |
| `access-token-expiration` | Access Token 유효 시간, 밀리초 |

`1800000`밀리초는 30분입니다.

기본값은 로컬 실습용입니다. 실제 배포 Secret은 충분히 긴 무작위 값을 환경변수나 비밀 관리 시스템으로 주입하고 Git 저장소, 위키나 프론트엔드 코드에 기록하지 않습니다.

## 06-4. `@ConfigurationProperties`

```text
src/main/java/com/ducami/studymate/global/security/JwtProperties.java
```

```java
package com.ducami.studymate.global.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "jwt")
public record JwtProperties(
        String issuer,
        String secret,
        long accessTokenExpiration
) {
}
```

설정 클래스를 활성화합니다.

```java
@EnableConfigurationProperties(JwtProperties.class)
@Configuration
public class SecurityConfig {
}
```

문자열 설정을 타입이 있는 객체로 묶으면 키와 타입을 한곳에서 관리할 수 있습니다.

## 06-5. JWT 구조

JWT는 Claim 집합을 표현하는 표준입니다. 이 과정에서는 서명된 JWT, 즉 JWS 형태의 Access Token을 사용합니다.

Compact Token은 일반적으로 점으로 구분된 세 부분입니다.

```text
header.payload.signature
```

### Header

Token 종류와 서명 알고리즘 정보를 담습니다.

### Payload

Claim을 담습니다.

| Claim | 저장할 정보 |
| --- | --- |
| `sub` | 사용자 ID |
| `email` | 사용자 이메일 |
| `authority` | 사용자 권한 |
| `iss` | 발급자 |
| `iat` | 발급 시각 |
| `exp` | 만료 시각 |

### Signature

Header와 Payload가 발급 후 변경되지 않았는지 서버 키로 검증할 수 있게 합니다.

서명은 암호화가 아닙니다. Payload는 Base64URL 디코딩으로 내용을 볼 수 있으므로 비밀번호, DB 비밀번호나 API Secret을 넣지 않습니다.

## 06-6. Token 타입 분리

내부 Token 생성 결과입니다.

```java
package com.ducami.studymate.global.security;

public record JwtToken(String accessToken) {
}
```

외부 API 응답 DTO입니다.

```java
package com.ducami.studymate.domain.auth.dto.response;

import com.ducami.studymate.global.security.JwtToken;

public record TokenResponse(String accessToken) {

    public static TokenResponse from(JwtToken token) {
        return new TokenResponse(token.accessToken());
    }
}
```

현재 필드는 같지만 내부 생성 결과와 외부 API 계약의 책임을 분리합니다. 이후 Refresh Token이나 만료 시간이 추가될 때 변경 범위를 나누기 쉽습니다.

## 06-7. JwtProvider 작성

```text
src/main/java/com/ducami/studymate/global/security/JwtProvider.java
```

```java
package com.ducami.studymate.global.security;

import com.ducami.studymate.domain.user.entity.UserEntity;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Component;

@Component
public class JwtProvider {

    private final JwtProperties properties;
    private final SecretKey key;

    public JwtProvider(JwtProperties properties) {
        this.properties = properties;
        this.key = Keys.hmacShaKeyFor(
                properties.secret()
                        .getBytes(StandardCharsets.UTF_8)
        );
    }

    public JwtToken generateToken(UserEntity user) {
        long now = System.currentTimeMillis();
        Date issuedAt = new Date(now);
        Date expiration = new Date(
                now + properties.accessTokenExpiration()
        );

        String accessToken = Jwts.builder()
                .issuer(properties.issuer())
                .subject(String.valueOf(user.getId()))
                .claim("email", user.getEmail())
                .claim("authority", user.getRole().name())
                .issuedAt(issuedAt)
                .expiration(expiration)
                .signWith(key)
                .compact();

        return new JwtToken(accessToken);
    }

    public Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(key)
                .requireIssuer(properties.issuer())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    public Long getUserId(String token) {
        return Long.valueOf(parse(token).getSubject());
    }
}
```

`JwtProvider`는 Token 생성, 서명과 만료 검증, Claim 읽기와 사용자 ID 추출을 담당합니다. Controller가 JWT Library를 직접 다루지 않고 AuthService와 Filter가 Provider를 공유합니다.

Secret 길이가 알고리즘 요구보다 짧으면 JJWT가 Token 생성을 거부할 수 있습니다. 로컬 기본값도 최소 길이를 충족하도록 두고 운영 환경에서는 별도 Secret을 주입합니다.

## 06-8. 로그인 응답을 Token으로 변경

Chapter 05의 `AuthService.login()` 마지막 부분을 바꿉니다.

```java
private final JwtProvider jwtProvider;

public TokenResponse login(LoginRequest request) {
    UserEntity user = userRepository.findByEmail(request.email())
            .orElseThrow(InvalidCredentialsException::new);

    if (!passwordEncoder.matches(
            request.password(),
            user.getPassword()
    )) {
        throw new InvalidCredentialsException();
    }

    return TokenResponse.from(jwtProvider.generateToken(user));
}
```

응답 예시입니다.

```json
{
  "status": 200,
  "message": "로그인에 성공했습니다.",
  "data": {
    "accessToken": "eyJ..."
  }
}
```

클라이언트는 이후 요청 Header에 Token을 전달합니다.

```http
Authorization: Bearer eyJ...
```

`Bearer` 뒤에는 공백 한 칸이 필요합니다.

## 06-9. Filter가 필요한 이유

모든 Controller에서 Header를 직접 읽고 Token을 검사하면 인증 코드가 반복됩니다. Servlet Filter는 Controller보다 먼저 모든 요청을 처리할 수 있습니다.

```text
클라이언트 요청
→ Spring Security Filter Chain
→ JWT Filter
→ DispatcherServlet
→ Controller
```

JWT Filter는 다음 순서로 동작합니다.

1. `Authorization` Header를 읽습니다.
2. `Bearer `로 시작하는지 확인합니다.
3. Token 문자열을 추출합니다.
4. 서명, 발급자와 만료를 검증합니다.
5. `sub`에서 사용자 ID를 읽습니다.
6. DB에서 User를 조회합니다.
7. 현재 사용자를 나타내는 Principal을 만듭니다.
8. `Authentication`을 생성합니다.
9. `SecurityContext`에 저장합니다.
10. 다음 Filter로 요청을 전달합니다.

## 06-10. UserPrincipal 작성

```text
src/main/java/com/ducami/studymate/global/security/UserPrincipal.java
```

```java
package com.ducami.studymate.global.security;

import com.ducami.studymate.domain.user.entity.UserEntity;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

public record UserPrincipal(
        Long userId,
        String email,
        List<GrantedAuthority> authorities
) {
    public static UserPrincipal from(UserEntity user) {
        return new UserPrincipal(
                user.getId(),
                user.getEmail(),
                List.of(new SimpleGrantedAuthority(
                        "ROLE_" + user.getRole().name()
                ))
        );
    }
}
```

`principal`은 현재 사용자를 나타내는 객체이고 `authorities`는 사용자가 가진 권한입니다.

## 06-11. JwtAuthenticationFilter 작성

```text
src/main/java/com/ducami/studymate/global/security/JwtAuthenticationFilter.java
```

```java
package com.ducami.studymate.global.security;

import com.ducami.studymate.domain.user.entity.UserEntity;
import com.ducami.studymate.domain.user.exception.UserNotFoundException;
import com.ducami.studymate.domain.user.repository.UserRepository;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter
        extends OncePerRequestFilter {

    private static final String PREFIX = "Bearer ";

    private final JwtProvider jwtProvider;
    private final UserRepository userRepository;

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        String header = request.getHeader("Authorization");

        if (header != null && header.startsWith(PREFIX)) {
            String token = header.substring(PREFIX.length());

            try {
                Long userId = jwtProvider.getUserId(token);
                UserEntity user = userRepository.findById(userId)
                        .orElseThrow(UserNotFoundException::new);
                UserPrincipal principal = UserPrincipal.from(user);

                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(
                                principal,
                                null,
                                principal.authorities()
                        );

                SecurityContextHolder.getContext()
                        .setAuthentication(authentication);
            } catch (JwtException | IllegalArgumentException exception) {
                SecurityContextHolder.clearContext();
            }
        }

        filterChain.doFilter(request, response);
    }
}
```

잘못된 Token을 인증 성공으로 처리해서는 안 됩니다. 위 예시는 인증 정보를 만들지 않고 다음 단계로 넘기며, 보호된 Endpoint에서는 Spring Security가 인증 실패로 처리합니다.

User 조회 실패 같은 도메인 예외를 Filter에서 어떻게 응답으로 변환할지는 별도 정책이 필요합니다. Filter 단계의 예외는 Controller Advice가 처리하지 못할 수 있으므로 인증 진입점과 접근 거부 Handler에서 JSON 응답을 작성하는 편이 명확합니다.

## 06-12. SecurityFilterChain 설정

```text
src/main/java/com/ducami/studymate/global/config/SecurityConfig.java
```

```java
package com.ducami.studymate.global.config;

import com.ducami.studymate.global.security.JwtAuthenticationFilter;
import com.ducami.studymate.global.security.JwtProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@RequiredArgsConstructor
@EnableConfigurationProperties(JwtProperties.class)
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http
    ) throws Exception {
        return http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session
                        .sessionCreationPolicy(
                                SessionCreationPolicy.STATELESS
                        ))
                .authorizeHttpRequests(authorize -> authorize
                        .requestMatchers(
                                "/api/v1/users/signup",
                                "/api/v1/auth/login"
                        ).permitAll()
                        .anyRequest().authenticated()
                )
                .addFilterBefore(
                        jwtAuthenticationFilter,
                        UsernamePasswordAuthenticationFilter.class
                )
                .build();
    }
}
```

회원가입과 로그인은 Token을 받기 전 사용하는 API이므로 공개합니다. 그 밖의 요청은 인증된 사용자만 접근할 수 있습니다.

`STATELESS`는 Spring Security가 로그인 상태를 HTTP Session에 저장해 다음 요청에서 복원하는 방식을 사용하지 않도록 합니다. 각 요청은 필요한 인증 정보를 Token으로 전달합니다.

CSRF를 비활성화하는 설정은 Header 기반 Stateless API를 전제로 한 것입니다. Cookie 기반 인증이나 브라우저 Session을 사용한다면 같은 설정을 그대로 적용하지 않고 위협 모델에 맞게 검토합니다.

## 06-13. `SecurityContext`와 현재 사용자

Filter가 만든 `Authentication`은 `SecurityContextHolder` 안에 저장됩니다. Controller에서는 principal을 매개변수로 받을 수 있습니다.

```java
@PostMapping
public ResponseEntity<ApiResponse<Long>> create(
        @AuthenticationPrincipal UserPrincipal principal,
        @Valid @RequestBody CreateStudyRequest request
) {
    Long studyId = studyService.create(
            principal.userId(),
            request
    );

    return ResponseEntity
            .status(HttpStatus.CREATED)
            .body(ApiResponse.success(
                    HttpStatus.CREATED.value(),
                    "스터디를 생성했습니다.",
                    studyId
            ));
}
```

Controller는 인증된 사용자 ID를 Service에 전달합니다. Service는 이를 이용해 작성자 관계를 저장하고 권한을 검증합니다.

## 06-14. Study owner 연결

Study가 어떤 사용자에게 속하는지 관계를 추가합니다.

```java
@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "owner_id", nullable = false)
private UserEntity owner;
```

생성할 때 인증된 User를 전달합니다.

```java
@Transactional
public Long create(
        Long userId,
        CreateStudyRequest request
) {
    UserEntity owner = userRepository.findById(userId)
            .orElseThrow(UserNotFoundException::new);

    StudyEntity study = StudyEntity.create(
            owner,
            request.title(),
            request.content()
    );

    return studyRepository.save(study).getId();
}
```

수정과 삭제 전에 작성자를 검사합니다.

```java
public void validateOwner(Long userId) {
    if (!owner.getId().equals(userId)) {
        throw new StudyAccessDeniedException();
    }
}
```

```java
@Transactional
public void update(
        Long userId,
        Long studyId,
        UpdateStudyRequest request
) {
    StudyEntity study = getStudy(studyId);
    study.validateOwner(userId);
    study.update(request.title(), request.content());
}
```

## 06-15. Todo author와 부모 권한

Todo에도 작성자를 직접 저장할 수 있습니다.

```java
@ManyToOne(fetch = FetchType.LAZY)
@JoinColumn(name = "author_id", nullable = false)
private UserEntity author;
```

또는 Study의 owner만 Todo를 관리할 수 있다는 규칙을 사용해 Todo 변경 시 부모 Study의 owner를 검증할 수도 있습니다. 어떤 관계를 저장할지는 서비스 요구에 따라 결정합니다.

중요한 점은 URL에 ID가 있다는 이유만으로 수정 권한이 생기지 않는다는 것입니다. 인증된 사용자와 리소스 소유 관계를 Service에서 비교해야 합니다.

## 06-16. 401과 403

### `401 Unauthorized`

현재 사용자를 인증할 수 없습니다.

- Token이 없음
- Token 형식이 잘못됨
- 서명이 유효하지 않음
- Token이 만료됨

### `403 Forbidden`

사용자는 인증되었지만 해당 작업 권한이 없습니다.

- 다른 사용자의 Study 수정
- 다른 사용자의 Todo 삭제
- 필요한 권한이 없는 관리 기능 접근

`401`의 이름에 Unauthorized가 들어가지만 일반적인 API에서는 인증 실패에 사용하고, 인증 후 권한 부족은 `403`으로 구분합니다.

Spring Security 단계의 오류를 기존 `ErrorResponse`와 같은 JSON으로 만들려면 `AuthenticationEntryPoint`와 `AccessDeniedHandler`를 작성해 Security 설정에 연결합니다.

## 06-17. 전체 인증 흐름

```text
POST /api/v1/auth/login
→ 이메일과 비밀번호 검증
→ JWT Access Token 발급

POST /api/v1/studies
Authorization: Bearer <token>
→ Security Filter Chain
→ JwtAuthenticationFilter
→ 서명·만료 검증
→ User 조회
→ Authentication 생성
→ SecurityContext 저장
→ Controller의 @AuthenticationPrincipal
→ Service에서 owner 저장
```

수정 요청은 인증 뒤 인가가 추가됩니다.

```text
PUT /api/v1/studies/10
→ Token으로 현재 사용자 1 인증
→ Study 10 조회
→ Study 10 owner가 사용자 1인지 확인
→ 같으면 수정
→ 다르면 403
```

## 직접 확인하기

다음 순서로 전체 흐름을 테스트합니다.

1. 사용자 A와 B를 회원가입합니다.
2. 사용자 A로 로그인해 Access Token을 받습니다.
3. Token 없이 보호된 Study API를 호출해 `401`을 확인합니다.
4. A의 Token으로 Study를 생성합니다.
5. 같은 Token으로 Study를 수정해 성공하는지 확인합니다.
6. 사용자 B의 Token으로 A의 Study를 수정해 `403`을 확인합니다.
7. 만료되거나 서명이 변경된 Token으로 요청해 `401`을 확인합니다.
8. 회원가입과 로그인은 Token 없이 접근 가능한지 확인합니다.

```bash
./gradlew test --tests '*SecurityFlowTest'
```

테스트용 Secret과 운영 Secret을 섞지 않습니다. 테스트에서는 고정된 교육용 설정을 사용하고 실제 배포 Secret은 저장소에 포함하지 않습니다.

## 학습 확인

- 인증과 인가의 차이를 Study 수정 예시로 설명할 수 있나요?
- 서명된 JWT Payload에 민감한 비밀값을 넣으면 안 되는 이유를 설명할 수 있나요?
- Filter에서 만든 `Authentication`이 Controller의 `@AuthenticationPrincipal`까지 전달되는 흐름을 설명할 수 있나요?
- 같은 Token으로 인증에 성공해도 다른 사용자의 Study를 수정할 수 없는 이유를 설명할 수 있나요?
- `401`과 `403`을 어떤 상황에서 구분하는지 설명할 수 있나요?

## 과정 마무리

이제 StudyMate에는 Study와 Todo CRUD, 관계형 데이터 모델, 공통 응답과 예외 처리, 사용자 저장, 로그인 검증과 JWT 인증·인가 흐름이 연결되었습니다.

과정을 마친 뒤에는 코드를 짧게 줄이는 것보다 다음 내용을 자신의 말로 설명할 수 있는지 확인합니다.

- 요청이 Filter, Controller, Service와 Repository를 거치는 순서
- DTO와 Entity를 분리한 이유
- 트랜잭션 안에서 JPA가 상태를 관리하는 방식
- Foreign Key와 Entity 연관관계의 연결
- 예외가 HTTP 오류 응답으로 바뀌는 위치
- 인증된 사용자와 리소스 작성자를 비교하는 위치

## 공식 참고 문서

- [Spring Security Servlet Architecture](https://docs.spring.io/spring-security/reference/servlet/architecture.html)
- [Spring Security Authorization](https://docs.spring.io/spring-security/reference/servlet/authorization/index.html)
- [Spring Security Session Management](https://docs.spring.io/spring-security/reference/servlet/authentication/session-management.html)
- [JJWT 프로젝트 문서](https://github.com/jwtk/jjwt)
- [RFC 7519 JSON Web Token](https://www.rfc-editor.org/rfc/rfc7519)
