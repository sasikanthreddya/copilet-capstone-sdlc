package com.collegemanagement.student.exception;

import com.collegemanagement.common.ErrorCode;

/**
 * Raised for a registration request that fails a business validation rule
 * (password mismatch or password policy violation) rather than bean
 * validation (missing field), which Spring handles separately.
 */
public class RegistrationValidationException extends RuntimeException {

    private final ErrorCode errorCode;

    public RegistrationValidationException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
    }

    public ErrorCode getErrorCode() {
        return errorCode;
    }
}
