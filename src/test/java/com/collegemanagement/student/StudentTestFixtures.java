package com.collegemanagement.student;

import com.collegemanagement.student.dto.StudentRegistrationRequest;

import java.util.LinkedHashMap;
import java.util.Map;

/** Shared valid-registration defaults, so test classes do not each hardcode their own (CR-2). */
final class StudentTestFixtures {

    static final String FIRST_NAME = "Ada";
    static final String LAST_NAME = "Lovelace";
    static final String VALID_PASSWORD = "Password1";

    private StudentTestFixtures() {
    }

    static StudentRegistrationRequest request(String username, String password, String confirmPassword) {
        StudentRegistrationRequest request = new StudentRegistrationRequest();
        request.setFirstName(FIRST_NAME);
        request.setLastName(LAST_NAME);
        request.setUsername(username);
        request.setPassword(password);
        request.setConfirmPassword(confirmPassword);
        return request;
    }

    static Map<String, String> requestBody(String username, String password, String confirmPassword) {
        Map<String, String> body = new LinkedHashMap<>();
        body.put("firstName", FIRST_NAME);
        body.put("lastName", LAST_NAME);
        body.put("username", username);
        body.put("password", password);
        body.put("confirmPassword", confirmPassword);
        return body;
    }
}
