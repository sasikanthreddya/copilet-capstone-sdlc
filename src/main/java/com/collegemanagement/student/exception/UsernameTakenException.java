package com.collegemanagement.student.exception;

public class UsernameTakenException extends RuntimeException {

    public UsernameTakenException(String username) {
        super("Username already registered: " + username);
    }
}
