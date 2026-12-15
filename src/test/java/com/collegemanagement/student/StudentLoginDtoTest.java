package com.collegemanagement.student;

import com.collegemanagement.student.dto.StudentLoginRequest;
import com.collegemanagement.student.dto.StudentLoginResponse;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;

class StudentLoginDtoTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void request_preservesUsernameAndPasswordExactly() {
        StudentLoginRequest request = new StudentLoginRequest();
        request.setUsername("  Ada  ");
        request.setPassword("  Secret1  ");

        assertThat(request.getUsername()).isEqualTo("  Ada  ");
        assertThat(request.getPassword()).isEqualTo("  Secret1  ");
        assertThat(validator.validate(request)).isEmpty();
    }

    @Test
    void request_rejectsMissingOrBlankRequiredFields() {
        StudentLoginRequest request = new StudentLoginRequest();
        request.setUsername("   ");

        Set<String> violations = validator.validate(request).stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(Collectors.toSet());

        assertThat(violations).containsExactlyInAnyOrder("username", "password");
    }

    @Test
    void response_serializesOnlyUsernameAndMessage() {
        StudentLoginResponse response = new StudentLoginResponse("Ada", "Login successful");

        Map<String, String> serialized = objectMapper.convertValue(
                response, new TypeReference<Map<String, String>>() { });

        assertThat(serialized)
                .containsOnlyKeys("username", "message")
                .containsEntry("username", "Ada")
                .containsEntry("message", "Login successful");
    }
}
