package com.ducami.studymate.practice;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.Arrays;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityManagerFactory;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

final class PracticeContracts {

    private PracticeContracts() {
    }

    static String source(String relativePath) {
        Path path = Path.of(relativePath);
        try {
            assertTrue(Files.isRegularFile(path), "필수 구현 파일이 없습니다: " + relativePath);
            return Files.readString(path);
        } catch (IOException exception) {
            fail("구현 파일을 읽지 못했습니다: " + relativePath, exception);
            return "";
        }
    }

    static void contains(String relativePath, String... fragments) {
        String source = source(relativePath);
        for (String fragment : fragments) {
            assertTrue(source.contains(fragment),
                    relativePath + "에 다음 계약이 없습니다: " + fragment);
        }
    }

    static void any(String relativePath, String... fragments) {
        String source = source(relativePath);
        for (String fragment : fragments) {
            if (source.contains(fragment)) {
                return;
            }
        }
        fail(relativePath + "에 필요한 구현 중 하나가 없습니다: " + String.join(", ", fragments));
    }

    static void setField(Object target, String fieldName, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }

    static String accessToken(ObjectMapper objectMapper, MvcResult result) throws Exception {
        JsonNode token = objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data")
                .path("accessToken");
        assertFalse(token.isMissingNode() || token.asText().isBlank());
        return token.asText();
    }

    static long dataId(ObjectMapper objectMapper, MvcResult result) throws Exception {
        JsonNode data = objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data");
        assertTrue(data.isNumber());
        return data.longValue();
    }

    static String login(MockMvc mockMvc, ObjectMapper objectMapper, String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"password123"}
                                """.formatted(email)))
                .andExpect(status().isOk())
                .andReturn();
        return accessToken(objectMapper, result);
    }

    static String signupAndLogin(MockMvc mockMvc, ObjectMapper objectMapper, String email)
            throws Exception {
        mockMvc.perform(post("/api/v1/users/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"practice-user","email":"%s","password":"password123"}
                                """.formatted(email)))
                .andExpect(status().isCreated());
        return login(mockMvc, objectMapper, email);
    }

    record StudySeed(long id, String token) {
    }

    static StudySeed createStudy(MockMvc mockMvc, ObjectMapper objectMapper, String email)
            throws Exception {
        var request = post("/api/v1/studies")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"title":"practice study","content":"practice content"}
                        """);
        MvcResult result = mockMvc.perform(request).andReturn();
        if (result.getResponse().getStatus() == 401) {
            String token = signupAndLogin(mockMvc, objectMapper, email);
            result = mockMvc.perform(post("/api/v1/studies")
                            .header("Authorization", "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"title":"practice study","content":"practice content"}
                                    """))
                    .andExpect(status().isCreated())
                    .andReturn();
            return new StudySeed(dataId(objectMapper, result), token);
        }
        assertEquals(201, result.getResponse().getStatus());
        return new StudySeed(dataId(objectMapper, result), "");
    }

    static Object responseBody(Object response) throws Exception {
        assertTrue(response instanceof ResponseEntity<?>);
        Object body = ((ResponseEntity<?>) response).getBody();
        assertNotNull(body);
        return body;
    }
}

@SpringBootTest
class PersistenceSmokeTest {

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void studyEntityAndRepositoryAreManagedByTheRunningApplication() throws Exception {
        Class<?> entityClass = Class.forName(
                "com.ducami.studymate.domain.study.entity.StudyEntity");
        var entityType = entityManagerFactory.getMetamodel().entity(entityClass);
        assertTrue(entityType.getAttributes().stream()
                .anyMatch(attribute -> attribute.getName().equals("id")));
        assertTrue(entityType.getAttributes().stream()
                .anyMatch(attribute -> attribute.getName().equals("title")));
        assertTrue(entityType.getAttributes().stream()
                .anyMatch(attribute -> attribute.getName().equals("content")));

        Integer rowCount = jdbcTemplate.queryForObject(
                "select count(*) from tb_studies", Integer.class);
        assertTrue(rowCount != null && rowCount >= 0);

        Class<?> repositoryClass = Class.forName(
                "com.ducami.studymate.domain.study.repository.StudyRepository");
        assertTrue(Arrays.stream(repositoryClass.getInterfaces())
                .anyMatch(parent -> parent.getSimpleName().equals("JpaRepository")));

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/entity/StudyEntity.java",
                "@Entity", "@Table", "tb_studies", "@Id", "GenerationType.IDENTITY",
                "title", "content");
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/repository/StudyRepository.java",
                "JpaRepository", "StudyEntity");
    }
}

@SpringBootTest
@AutoConfigureMockMvc
class StudyQueryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void studyQueryReturnsDtosAndNotFoundForMissingStudy() throws Exception {
        mockMvc.perform(get("/api/v1/studies"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());
        mockMvc.perform(get("/api/v1/studies/999999999"))
                .andExpect(status().isNotFound());

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/controller/StudyController.java",
                "@RestController", "@GetMapping", "StudyService", "StudyResponse");
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/service/StudyService.java",
                "findAll", "findById", "StudyRepository");
        PracticeContracts.any(
                "src/main/java/com/ducami/studymate/domain/study/dto/response/StudyResponse.java",
                "record", "class");
    }
}

@SpringBootTest
@AutoConfigureMockMvc
class StudyCreateValidationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void studyCreationRejectsBlankTitleAndReturnsCreatedId() throws Exception {
        MvcResult unauthenticated = mockMvc.perform(post("/api/v1/studies")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"   ","content":"내용"}
                                """))
                .andReturn();
        String token = "";
        if (unauthenticated.getResponse().getStatus() == 401) {
            mockMvc.perform(post("/api/v1/users/signup")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"name":"study-owner","email":"study-owner@example.com","password":"password123"}
                                    """))
                    .andExpect(status().isCreated());
            token = PracticeContracts.login(mockMvc, objectMapper, "study-owner@example.com");
        } else {
            assertEquals(400, unauthenticated.getResponse().getStatus());
        }
        var blankRequest = post("/api/v1/studies")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"title":"   ","content":"내용"}
                        """);
        if (!token.isBlank()) blankRequest.header("Authorization", "Bearer " + token);
        mockMvc.perform(blankRequest).andExpect(status().isBadRequest());
        var validRequest = post("/api/v1/studies")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"title":"첫 스터디","content":"내용"}
                        """);
        if (!token.isBlank()) validRequest.header("Authorization", "Bearer " + token);
        mockMvc.perform(validRequest)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data").isNumber());

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/dto/request/CreateStudyRequest.java",
                "@NotBlank", "title");
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/controller/StudyController.java",
                "@PostMapping", "@Valid", "CreateStudyRequest");
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/service/StudyService.java",
                "save", "StudyEntity");
    }
}

@SpringBootTest
@AutoConfigureMockMvc
class StudyUpdateControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void studyUpdateChangesOnlyTheProvidedFields() throws Exception {
        PracticeContracts.StudySeed study = PracticeContracts.createStudy(
                mockMvc, objectMapper, "study-update@example.com");
        var request = put("/api/v1/studies/{id}", study.id())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"content":"updated content"}
                        """);
        if (!study.token().isBlank()) {
            request.header("Authorization", "Bearer " + study.token());
        }
        mockMvc.perform(request).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/studies/{id}", study.id()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.title").value("practice study"))
                .andExpect(jsonPath("$.data.content").value("updated content"));

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/dto/request/UpdateStudyRequest.java",
                "title", "content");
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/service/StudyService.java",
                "@Transactional", "update", "StudyEntity");
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/controller/StudyController.java",
                "@PutMapping", "UpdateStudyRequest");
    }
}

@SpringBootTest
@AutoConfigureMockMvc
class StudyDeleteTransactionTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void studyDeleteRemovesAnExistingStudyAndRejectsTheNextLookup() throws Exception {
        PracticeContracts.StudySeed study = PracticeContracts.createStudy(
                mockMvc, objectMapper, "study-delete@example.com");
        var request = org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .delete("/api/v1/studies/{id}", study.id());
        if (!study.token().isBlank()) {
            request.header("Authorization", "Bearer " + study.token());
        }
        mockMvc.perform(request).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/studies/{id}", study.id()))
                .andExpect(status().isNotFound());

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/service/StudyService.java",
                "@Transactional", "delete", "studyRepository.delete");
        PracticeContracts.any(
                "src/main/java/com/ducami/studymate/domain/study/service/StudyService.java",
                "StudyNotFoundException", "orElseThrow");
    }
}

@SpringBootTest
class TodoRelationshipTest {

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    @Test
    void todoEntityIsManagedWithStudyAndStringStatusAttributes() throws Exception {
        Class<?> entityClass = Class.forName(
                "com.ducami.studymate.domain.todo.entity.TodoEntity");
        var entityType = entityManagerFactory.getMetamodel().entity(entityClass);
        assertTrue(entityType.getAttributes().stream()
                .anyMatch(attribute -> attribute.getName().equals("study")));
        assertTrue(entityType.getAttributes().stream()
                .anyMatch(attribute -> attribute.getName().equals("status")));

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/todo/entity/TodoEntity.java",
                "@Entity", "tb_todos", "@ManyToOne", "FetchType.LAZY", "@JoinColumn",
                "@Enumerated", "EnumType.STRING", "PENDING");
    }
}

@SpringBootTest
@AutoConfigureMockMvc
class TodoQueryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void todoQueryReturnsAStudyScopedList() throws Exception {
        MvcResult firstCreate = mockMvc.perform(post("/api/v1/studies")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"todo study","content":"content"}
                                """))
                .andReturn();
        String token = "";
        long studyId;
        if (firstCreate.getResponse().getStatus() == 401) {
            mockMvc.perform(post("/api/v1/users/signup")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"name":"todo-owner","email":"todo-owner@example.com","password":"password123"}
                                    """))
                    .andExpect(status().isCreated());
            token = PracticeContracts.login(mockMvc, objectMapper, "todo-owner@example.com");
            var createRequest = post("/api/v1/studies")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("""
                            {"title":"todo study","content":"content"}
                            """);
            studyId = PracticeContracts.dataId(objectMapper,
                    mockMvc.perform(createRequest).andExpect(status().isCreated()).andReturn());
        } else {
            assertEquals(201, firstCreate.getResponse().getStatus());
            studyId = PracticeContracts.dataId(objectMapper, firstCreate);
        }
        mockMvc.perform(get("/api/v1/studies/{studyId}/todos", studyId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/todo/controller/TodoController.java",
                "@GetMapping", "studyId", "TodoService");
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/todo/repository/TodoRepository.java",
                "findAllByStudyIdOrderByIdAsc", "findByIdAndStudyId");
    }
}

@SpringBootTest
@AutoConfigureMockMvc
class TodoMutationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void todoMutationUpdatesContentStatusAndDeleteSeparately() throws Exception {
        PracticeContracts.StudySeed study = PracticeContracts.createStudy(
                mockMvc, objectMapper, "todo-mutation@example.com");
        String token = study.token();
        var createRequest = post("/api/v1/studies/{studyId}/todos", study.id())
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"content":"first content"}
                        """);
        if (!token.isBlank()) {
            createRequest.header("Authorization", "Bearer " + token);
        }
        MvcResult created = mockMvc.perform(createRequest).andReturn();
        if (created.getResponse().getStatus() == 401) {
            token = PracticeContracts.signupAndLogin(
                    mockMvc, objectMapper, "todo-mutation-author@example.com");
            created = mockMvc.perform(post("/api/v1/studies/{studyId}/todos", study.id())
                            .header("Authorization", "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"content":"first content"}
                                    """))
                    .andExpect(status().isCreated())
                    .andReturn();
        }
        assertEquals(201, created.getResponse().getStatus());
        long todoId = PracticeContracts.dataId(objectMapper, created);

        var updateRequest = put("/api/v1/studies/{studyId}/todos/{todoId}", study.id(), todoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"content":"updated content"}
                        """);
        if (!token.isBlank()) updateRequest.header("Authorization", "Bearer " + token);
        mockMvc.perform(updateRequest).andExpect(status().isOk());

        var statusRequest = patch("/api/v1/studies/{studyId}/todos/{todoId}/status", study.id(), todoId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"status":"COMPLETED"}
                        """);
        if (!token.isBlank()) statusRequest.header("Authorization", "Bearer " + token);
        mockMvc.perform(statusRequest).andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/studies/{studyId}/todos/{todoId}", study.id(), todoId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content").value("updated content"))
                .andExpect(jsonPath("$.data.status").value("COMPLETED"));

        var deleteRequest = delete("/api/v1/studies/{studyId}/todos/{todoId}", study.id(), todoId);
        if (!token.isBlank()) deleteRequest.header("Authorization", "Bearer " + token);
        mockMvc.perform(deleteRequest).andExpect(status().isOk());

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/todo/service/TodoService.java",
                "update", "status", "delete", "findByIdAndStudyId");
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/todo/controller/TodoController.java",
                "@PutMapping", "@PatchMapping", "@DeleteMapping");
    }
}

class DomainExceptionTest {
    @Test
    void domainExceptionsCarryTypedStatusInformation() throws Exception {
        Class<?> statusType = Class.forName(
                "com.ducami.studymate.domain.study.exception.StudyStatusCode");
        Object notFoundStatus = Arrays.stream(statusType.getEnumConstants())
                .filter(value -> ((Enum<?>) value).name().equals("STUDY_NOT_FOUND"))
                .findFirst()
                .orElseThrow();
        Class<?> applicationException = Class.forName(
                "com.ducami.studymate.global.exception.ApplicationException");
        Class<?> notFoundException = Class.forName(
                "com.ducami.studymate.domain.study.exception.StudyNotFoundException");
        Object exception = notFoundException.getDeclaredConstructor().newInstance();
        Method getStatusCode = applicationException.getMethod("getStatusCode");
        assertTrue(applicationException.isAssignableFrom(notFoundException));
        assertEquals(notFoundStatus, getStatusCode.invoke(exception));

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/global/exception/ApplicationException.java",
                "StatusCode", "statusCode");
        PracticeContracts.any(
                "src/main/java/com/ducami/studymate/domain/study/exception/StudyNotFoundException.java",
                "class", "record");
        PracticeContracts.any(
                "src/main/java/com/ducami/studymate/domain/study/exception/StudyStatusCode.java",
                "STUDY_NOT_FOUND", "enum");
    }
}

@SpringBootTest
class GlobalExceptionHandlerTest {

    @Autowired
    private ApplicationContext applicationContext;

    @Test
    void globalHandlerIsRegisteredForDomainAndValidationErrors() throws Exception {
        Class<?> handlerClass = Class.forName(
                "com.ducami.studymate.global.exception.handler.GlobalExceptionHandler");
        Object handler = applicationContext.getBean(handlerClass);
        assertTrue(handlerClass.isInstance(handler));
        assertTrue(handlerClass.isAnnotationPresent(RestControllerAdvice.class));
        assertTrue(Arrays.stream(handlerClass.getDeclaredMethods())
                .anyMatch(method -> method.isAnnotationPresent(ExceptionHandler.class)));

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/global/exception/handler/GlobalExceptionHandler.java",
                "@RestControllerAdvice", "@ExceptionHandler", "MethodArgumentNotValidException");
        PracticeContracts.any(
                "src/main/java/com/ducami/studymate/global/exception/handler/GlobalExceptionHandler.java",
                "StudyNotFoundException", "ApplicationException");
    }
}

class ApiResponseContractTest {
    @Test
    void createdFactoryKeepsHttpStatusAndBodyStatusInSync() throws Exception {
        Class<?> responseType = Class.forName(
                "com.ducami.studymate.global.data.ApiResponse");
        Method created = responseType.getMethod("created", String.class, Object.class);
        Object response = created.invoke(null, "created", 42L);
        ResponseEntity<?> entity = (ResponseEntity<?>) response;
        assertEquals(201, entity.getStatusCode().value());
        Object body = PracticeContracts.responseBody(response);
        Method status = body.getClass().getMethod("status");
        Method data = body.getClass().getMethod("data");
        assertEquals(201, status.invoke(body));
        assertEquals(42L, data.invoke(body));

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/global/data/ApiResponse.java",
                "record", "created", "data");
        PracticeContracts.any(
                "src/main/java/com/ducami/studymate/global/data/ApiResponse.java",
                "message", "status", "code");
    }
}

@SpringBootTest
@AutoConfigureMockMvc
class SignupControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void signupReturnsCreatedUserData() throws Exception {
        mockMvc.perform(post("/api/v1/users/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"tester","email":"tester@example.com","password":"password123"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.name").value("tester"))
                .andExpect(jsonPath("$.data.email").value("tester@example.com"))
                .andExpect(jsonPath("$.data.role").value("USER"));

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/user/controller/UserController.java",
                "@PostMapping", "UserService");
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/user/service/UserService.java",
                "PasswordEncoder", "save");
    }
}

@SpringBootTest
@AutoConfigureMockMvc
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void validCredentialsReturnATokenAndInvalidCredentialsAreRejected() throws Exception {
        mockMvc.perform(post("/api/v1/users/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"tester","email":"auth@example.com","password":"password123"}
                                """))
                .andExpect(status().isCreated());
        PracticeContracts.accessToken(new ObjectMapper(), mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"auth@example.com","password":"password123"}
                                """))
                .andExpect(status().isOk())
                .andReturn());
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"auth@example.com","password":"wrong-password"}
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginDelegatesCredentialVerificationToAuthService() {
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/auth/controller/AuthController.java",
                "@PostMapping", "AuthService");
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/auth/service/AuthService.java",
                "PasswordEncoder", "JwtProvider");
    }
}

@SpringBootTest
class JwtProviderTest {

    @Autowired
    private ApplicationContext applicationContext;

    @Test
    void jwtProviderRoundTripsUserIdWithoutPasswordClaims() throws Exception {
        Class<?> providerClass = Class.forName(
                "com.ducami.studymate.global.security.jwt.JwtProvider");
        Object provider = applicationContext.getBean(providerClass);
        Class<?> userClass = Class.forName(
                "com.ducami.studymate.domain.user.entity.UserEntity");
        var userConstructor = userClass.getDeclaredConstructor();
        userConstructor.setAccessible(true);
        Object user = userConstructor.newInstance();
        Class<?> roleClass = Class.forName(
                "com.ducami.studymate.domain.user.enums.UserRole");
        Object userRole = Arrays.stream(roleClass.getEnumConstants())
                .filter(value -> ((Enum<?>) value).name().equals("USER"))
                .findFirst()
                .orElseThrow();
        PracticeContracts.setField(user, "id", 42L);
        PracticeContracts.setField(user, "email", "jwt@example.com");
        PracticeContracts.setField(user, "role", userRole);
        Object token = providerClass.getMethod("generateToken", userClass).invoke(provider, user);
        String accessToken = (String) token.getClass().getMethod("accessToken").invoke(token);
        assertFalse(accessToken.isBlank());
        assertEquals(42L, providerClass.getMethod("getUserId", String.class)
                .invoke(provider, accessToken));
        Object claims = providerClass.getMethod("getClaims", String.class)
                .invoke(provider, accessToken);
        assertFalse(claims.toString().contains("password"));

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/global/security/jwt/JwtProvider.java",
                "generate", "parse", "validate");
        PracticeContracts.any(
                "src/main/java/com/ducami/studymate/global/security/jwt/JwtProvider.java",
                "SecretKey", "signWith", "Jwts");
    }
}

@SpringBootTest
@AutoConfigureMockMvc
class SecurityAuthenticationFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void protectedUserInfoRequiresAndAcceptsBearerAuthentication() throws Exception {
        mockMvc.perform(get("/api/v1/users/me"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/users/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"security-user","email":"security@example.com","password":"password123"}
                                """))
                .andExpect(status().isCreated());
        String token = PracticeContracts.login(mockMvc, objectMapper, "security@example.com");
        mockMvc.perform(get("/api/v1/users/me")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/global/security/jwt/filter/JwtAuthenticationFilter.java",
                "OncePerRequestFilter", "Authorization", "Bearer");
        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/global/security/config/SecurityConfig.java",
                "SecurityFilterChain", "addFilterBefore", "JwtAuthenticationFilter");
    }
}

@SpringBootTest
@AutoConfigureMockMvc
class AuthorizationFlowTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void protectedStudyMutationsDistinguishAuthenticationAndOwnership() throws Exception {
        mockMvc.perform(post("/api/v1/users/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"owner","email":"owner@example.com","password":"password123"}
                                """))
                .andExpect(status().isCreated());
        mockMvc.perform(post("/api/v1/users/signup")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"other","email":"other@example.com","password":"password123"}
                                """))
                .andExpect(status().isCreated());
        String ownerToken = PracticeContracts.login(mockMvc, objectMapper, "owner@example.com");
        String otherToken = PracticeContracts.login(mockMvc, objectMapper, "other@example.com");
        MvcResult created = mockMvc.perform(post("/api/v1/studies")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"owner study","content":"content"}
                                """))
                .andExpect(status().isCreated())
                .andReturn();
        long studyId = PracticeContracts.dataId(objectMapper, created);
        mockMvc.perform(put("/api/v1/studies/{id}", studyId)
                        .header("Authorization", "Bearer " + otherToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"hijack"}
                                """))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/v1/studies/{id}", studyId)
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"updated"}
                                """))
                .andExpect(status().isOk());
        mockMvc.perform(put("/api/v1/studies/{id}", studyId)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"title":"anonymous"}
                                """))
                .andExpect(status().isUnauthorized());

        PracticeContracts.contains(
                "src/main/java/com/ducami/studymate/domain/study/controller/StudyController.java",
                "AuthenticationPrincipal", "UserPrincipal");
        PracticeContracts.any(
                "src/main/java/com/ducami/studymate/domain/study/service/StudyService.java",
                "validateOwner", "ownerId", "getOwner");
        PracticeContracts.any(
                "src/main/java/com/ducami/studymate/domain/study/exception/StudyStatusCode.java",
                "FORBIDDEN", "UNAUTHORIZED");
    }
}
