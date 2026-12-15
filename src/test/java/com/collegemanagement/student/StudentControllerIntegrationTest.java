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
}
