package com.collegemanagement.student;

import com.collegemanagement.common.ErrorCode;
import com.collegemanagement.student.dto.StudentLoginRequest;
import com.collegemanagement.student.dto.StudentLoginResponse;
import com.collegemanagement.student.dto.StudentRegistrationRequest;
import com.collegemanagement.student.dto.StudentRegistrationResponse;
import com.collegemanagement.student.exception.InvalidCredentialsException;
import com.collegemanagement.student.exception.RegistrationValidationException;
import com.collegemanagement.student.exception.UsernameTakenException;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.regex.Pattern;

@Service
public class StudentService {

    // FR-4: 8-64 chars, at least one uppercase, one lowercase, one digit.
    private static final Pattern PASSWORD_PATTERN =
            Pattern.compile("^(?=.*[A-Z])(?=.*[a-z])(?=.*\\d).{8,64}$");

    private final StudentRepository studentRepository;
    private final PasswordEncoder passwordEncoder;

    public StudentService(StudentRepository studentRepository, PasswordEncoder passwordEncoder) {
        this.studentRepository = studentRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public StudentRegistrationResponse register(StudentRegistrationRequest request) {
        validatePassword(request.getPassword(), request.getConfirmPassword());

        // Service-level pre-check (FR-5/FR-8): fast path for the common case.
        // The students.username unique constraint (NFR-3) is the real race guard.
        if (studentRepository.existsByUsername(request.getUsername())) {
            throw new UsernameTakenException(request.getUsername());
        }

        Student student = new Student(
                request.getFirstName(),
                request.getLastName(),
                request.getUsername(),
                passwordEncoder.encode(request.getPassword()));

        try {
            student = studentRepository.save(student);
        } catch (DataIntegrityViolationException e) {
            if (!violatesUsernameUniqueConstraint(e)) {
                // CR-1: do not assume every integrity violation is a username conflict -
                // only the students.username unique constraint maps to UsernameTakenException.
                throw e;
            }
            // A concurrent registration won the race between the pre-check and the insert.
            throw new UsernameTakenException(request.getUsername());
        }

        return new StudentRegistrationResponse(student.getId(), student.getUsername());
    }

    public StudentLoginResponse login(StudentLoginRequest request) {
        if (request.getUsername() == null || request.getUsername().trim().isEmpty()) {
            throw new RegistrationValidationException(
                    ErrorCode.MISSING_FIELD, "username is required");
        }
        if (request.getPassword() == null || request.getPassword().isBlank()) {
            throw new RegistrationValidationException(
                    ErrorCode.MISSING_FIELD, "password is required");
        }

        String trimmedUsername = request.getUsername().trim();
        String submittedPassword = request.getPassword();

        Student student = studentRepository.findByUsername(trimmedUsername)
                .orElseThrow(InvalidCredentialsException::new);

        if (!passwordEncoder.matches(submittedPassword, student.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }

        return new StudentLoginResponse(student.getUsername(), "Login successful");
    }

    private boolean violatesUsernameUniqueConstraint(DataIntegrityViolationException e) {
        Throwable cause = e.getCause();
        while (cause != null) {
            if (cause instanceof ConstraintViolationException cve) {
                String constraintName = cve.getConstraintName();
                return constraintName != null
                        && constraintName.toLowerCase().contains(Student.USERNAME_UNIQUE_CONSTRAINT);
            }
            cause = cause.getCause();
        }
        return false;
    }

    private void validatePassword(String password, String confirmPassword) {
        if (!password.equals(confirmPassword)) {
            throw new RegistrationValidationException(
                    ErrorCode.PASSWORD_MISMATCH, "password and confirmPassword must match");
        }
        if (!PASSWORD_PATTERN.matcher(password).matches()) {
            throw new RegistrationValidationException(
                    ErrorCode.PASSWORD_POLICY_VIOLATION,
                    "password must be 8-64 characters and contain an uppercase letter, "
                            + "a lowercase letter, and a digit");
        }
    }
}
