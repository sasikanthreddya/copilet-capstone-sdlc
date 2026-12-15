package com.collegemanagement.student;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class StudentControllerIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private StudentRepository studentRepository;

    @BeforeEach
    void cleanDatabase() {
        studentRepository.deleteAll();
    }

    private Map<String, String> requestBody(String username, String password, String confirmPassword) {
        return StudentTestFixtures.requestBody(username, password, confirmPassword);
    }

    private Map<String, String> requestBodyMissing(String fieldToOmit) {
        Map<String, String> body = requestBody("ada", "Password1", "Password1");
        body.remove(fieldToOmit);
        return body;
    }

    private Map<String, String> loginBody(String username, String password) {
        Map<String, String> body = new java.util.LinkedHashMap<>();
        body.put("username", username);
        body.put("password", password);
        return body;
    }

    private void registerAda() throws Exception {
        mockMvc.perform(post("/api/students/register")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(requestBody("Ada", "Password1", "Password1"))))
                .andExpect(status().isCreated());
    }

    @Test
    void register_withValidRequest_returns201WithUsernameAndNoPasswordFields() throws Exception {
        // AC-1, AC-7
        mockMvc.perform(post("/api/students/register")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(requestBody("ada", "Password1", "Password1"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value("ada"))
                .andExpect(jsonPath("$.id").exists())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.confirmPassword").doesNotExist());
    }

    @Test
    void register_withMissingField_returns400MissingField() throws Exception {
        // AC-2
        mockMvc.perform(post("/api/students/register")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(requestBodyMissing("username"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("MISSING_FIELD"));
    }

    @Test
    void register_withMismatchedPasswords_returns400PasswordMismatch() throws Exception {
        // AC-3
        mockMvc.perform(post("/api/students/register")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(requestBody("ada", "Password1", "Password2"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PASSWORD_MISMATCH"));
    }

    @Test
    void register_withTooShortPassword_returns400PasswordPolicyViolation() throws Exception {
        // AC-4
        mockMvc.perform(post("/api/students/register")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(requestBody("ada", "Pw1", "Pw1"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PASSWORD_POLICY_VIOLATION"));
    }

    @Test
    void register_withPasswordMissingDigit_returns400PasswordPolicyViolation() throws Exception {
        // AC-5
        mockMvc.perform(post("/api/students/register")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(requestBody("ada", "NoDigitsHere", "NoDigitsHere"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("PASSWORD_POLICY_VIOLATION"));
    }

    @Test
    void register_withDuplicateUsername_returns409UsernameTaken() throws Exception {
        // AC-6
        mockMvc.perform(post("/api/students/register")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(requestBody("ada", "Password1", "Password1"))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/students/register")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(requestBody("ada", "Password2", "Password2"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("USERNAME_TAKEN"));
    }

    @Test
    void register_usernameUniqueness_isCaseSensitive() throws Exception {
        // DR-1: case-sensitive uniqueness decision
        mockMvc.perform(post("/api/students/register")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(requestBody("Ada", "Password1", "Password1"))))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/students/register")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(requestBody("ada", "Password2", "Password2"))))
                .andExpect(status().isCreated());
    }

    @Test
    void login_withValidCredentials_returns200StoredUsernameAndNoSecrets() throws Exception {
        registerAda();

        mockMvc.perform(post("/api/students/login")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(loginBody("  Ada  ", "Password1"))))
                .andExpect(status().isOk())
                .andExpect(content().json("{\"username\":\"Ada\",\"message\":\"Login successful\"}", true))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.token").doesNotExist())
                .andExpect(jsonPath("$.session").doesNotExist())
                .andExpect(header().doesNotExist("Set-Cookie"));
    }

    @Test
    void login_withUnknownUsername_returnsExact401() throws Exception {
        mockMvc.perform(post("/api/students/login")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(loginBody("unknown", "Password1"))))
                .andExpect(status().isUnauthorized())
                .andExpect(content().json(
                        "{\"code\":\"INVALID_CREDENTIALS\",\"message\":\"Invalid username or password\"}",
                        true));
    }

    @Test
    void login_withWrongPassword_matchesUnknownCredentialResponse() throws Exception {
        registerAda();

        mockMvc.perform(post("/api/students/login")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(loginBody("Ada", "Wrong1"))))
                .andExpect(status().isUnauthorized())
                .andExpect(content().json(
                        "{\"code\":\"INVALID_CREDENTIALS\",\"message\":\"Invalid username or password\"}",
                        true));
    }

    @Test
    void login_withMissingOrBlankUsername_returnsExact400() throws Exception {
        Map<String, String> missingUsername = loginBody("Ada", "Password1");
        missingUsername.remove("username");
        mockMvc.perform(post("/api/students/login")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(missingUsername)))
                .andExpect(status().isBadRequest())
                .andExpect(content().json(
                        "{\"code\":\"MISSING_FIELD\",\"message\":\"username is required\"}",
                        true));

        mockMvc.perform(post("/api/students/login")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(loginBody("   ", "Password1"))))
                .andExpect(status().isBadRequest())
                .andExpect(content().json(
                        "{\"code\":\"MISSING_FIELD\",\"message\":\"username is required\"}",
                        true));
    }

    @Test
    void login_withMissingPassword_returnsExact400() throws Exception {
        mockMvc.perform(post("/api/students/login")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(loginBody("Ada", ""))))
                .andExpect(status().isBadRequest())
                .andExpect(content().json(
                        "{\"code\":\"MISSING_FIELD\",\"message\":\"password is required\"}",
                        true));
    }

    @Test
    void login_withOmittedPassword_returnsExact400() throws Exception {
        Map<String, String> request = loginBody("Ada", "Password1");
        request.remove("password");

        mockMvc.perform(post("/api/students/login")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(content().json(
                        "{\"code\":\"MISSING_FIELD\",\"message\":\"password is required\"}",
                        true));
    }

    @Test
    void login_withWhitespaceOnlyPassword_returnsExact400() throws Exception {
        mockMvc.perform(post("/api/students/login")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(loginBody("Ada", "   "))))
                .andExpect(status().isBadRequest())
                .andExpect(content().json(
                        "{\"code\":\"MISSING_FIELD\",\"message\":\"password is required\"}",
                        true));
    }

    @Test
    void login_passwordWithSurroundingWhitespace_doesNotMatchStoredPassword() throws Exception {
        registerAda();

        mockMvc.perform(post("/api/students/login")
                        .contentType("application/json")
                        .content(objectMapper.writeValueAsString(loginBody("Ada", "  Password1  "))))
                .andExpect(status().isUnauthorized())
                .andExpect(content().json(
                        "{\"code\":\"INVALID_CREDENTIALS\",\"message\":\"Invalid username or password\"}",
                        true));
    }
}
