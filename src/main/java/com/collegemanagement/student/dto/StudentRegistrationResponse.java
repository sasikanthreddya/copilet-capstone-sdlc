package com.collegemanagement.student.dto;

public class StudentRegistrationResponse {

    private final Long id;
    private final String username;

    public StudentRegistrationResponse(Long id, String username) {
        this.id = id;
        this.username = username;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }
}
