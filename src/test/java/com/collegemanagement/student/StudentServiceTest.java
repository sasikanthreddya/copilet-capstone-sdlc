package com.collegemanagement.student;

import com.collegemanagement.common.ErrorCode;
import com.collegemanagement.student.dto.StudentLoginRequest;
import com.collegemanagement.student.dto.StudentLoginResponse;
import com.collegemanagement.student.dto.StudentRegistrationResponse;
import com.collegemanagement.student.exception.InvalidCredentialsException;
import com.collegemanagement.student.exception.RegistrationValidationException;
import com.collegemanagement.student.exception.UsernameTakenException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.hibernate.exception.ConstraintViolationException;
import org.mockito.Mockito;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

class StudentServiceTest {

    private StudentRepository studentRepository;
    private PasswordEncoder passwordEncoder;
    private StudentService studentService;

    @BeforeEach
    void setUp() {
        studentRepository = Mockito.mock(StudentRepository.class);
        passwordEncoder = Mockito.mock(PasswordEncoder.class);
        studentService = new StudentService(studentRepository, passwordEncoder);
    }

    @Test
    void register_withValidRequest_hashesPasswordAndReturnsResponse() {
        // AC-1, FR-1, FR-9, NFR-1
        when(studentRepository.existsByUsername("ada")).thenReturn(false);
        when(passwordEncoder.encode("Password1")).thenReturn("hashed-value");
        when(studentRepository.save(any(Student.class))).thenAnswer(invocation -> {
            Student s = invocation.getArgument(0);
            assertThat(s.getPasswordHash()).isEqualTo("hashed-value");
            return new StudentWithId(s, 42L);
        });

        StudentRegistrationResponse response =
                studentService.register(StudentTestFixtures.request("ada", "Password1", "Password1"));

        assertThat(response.getUsername()).isEqualTo("ada");
        assertThat(response.getId()).isEqualTo(42L);
    }

    @Test
    void register_withMismatchedPasswords_throwsPasswordMismatch() {
        // AC-3, FR-3
        assertThatThrownBy(() -> studentService.register(StudentTestFixtures.request("ada", "Password1", "Password2")))
                .isInstanceOf(RegistrationValidationException.class)
                .satisfies(ex -> assertThat(((RegistrationValidationException) ex).getErrorCode())
                        .isEqualTo(ErrorCode.PASSWORD_MISMATCH));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "Short1",          // too short (< 8)
            "nouppercase1",    // missing uppercase
            "NOLOWERCASE1",    // missing lowercase
            "NoDigitsHere",    // missing digit
    })
    void register_withPolicyViolatingPassword_throwsPasswordPolicyViolation(String badPassword) {
        // AC-4, AC-5, FR-4
        assertThatThrownBy(() -> studentService.register(StudentTestFixtures.request("ada", badPassword, badPassword)))
                .isInstanceOf(RegistrationValidationException.class)
                .satisfies(ex -> assertThat(((RegistrationValidationException) ex).getErrorCode())
                        .isEqualTo(ErrorCode.PASSWORD_POLICY_VIOLATION));
    }

    @Test
    void register_withTakenUsername_throwsUsernameTakenException() {
        // AC-6, FR-5, FR-8
        when(studentRepository.existsByUsername("ada")).thenReturn(true);

        assertThatThrownBy(() -> studentService.register(StudentTestFixtures.request("ada", "Password1", "Password1")))
                .isInstanceOf(UsernameTakenException.class);
    }

    @Test
    void register_withRaceOnInsert_translatesToUsernameTakenException() {
        // NFR-3: DB-level race loses to a concurrent insert between the pre-check and save.
        when(studentRepository.existsByUsername("ada")).thenReturn(false);
        when(passwordEncoder.encode(anyString())).thenReturn("hashed-value");
        ConstraintViolationException cause = new ConstraintViolationException(
                "duplicate key", null, Student.USERNAME_UNIQUE_CONSTRAINT);
        when(studentRepository.save(any(Student.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate key", cause));

        assertThatThrownBy(() -> studentService.register(StudentTestFixtures.request("ada", "Password1", "Password1")))
                .isInstanceOf(UsernameTakenException.class);
    }

    @Test
    void register_withUnrelatedConstraintViolation_doesNotMaskItAsUsernameTaken() {
        // CR-1: only the students.username constraint should be translated to UsernameTakenException.
        when(studentRepository.existsByUsername("ada")).thenReturn(false);
        when(passwordEncoder.encode(anyString())).thenReturn("hashed-value");
        ConstraintViolationException cause = new ConstraintViolationException(
                "not null violation", null, "some_other_constraint");
        when(studentRepository.save(any(Student.class)))
                .thenThrow(new DataIntegrityViolationException("not null violation", cause));

        assertThatThrownBy(() -> studentService.register(StudentTestFixtures.request("ada", "Password1", "Password1")))
                .isInstanceOf(DataIntegrityViolationException.class)
                .isNotInstanceOf(UsernameTakenException.class);
    }

    @Test
    void login_withValidCredentials_returnsStoredUsernameWithoutPersisting() {
        StudentLoginRequest request = new StudentLoginRequest();
        request.setUsername("  request-user  ");
        request.setPassword("  Secret1  ");
        Student student = new Student("Ada", "Lovelace", "stored-user", "stored-hash");

        when(studentRepository.findByUsername("request-user")).thenReturn(java.util.Optional.of(student));
        when(passwordEncoder.matches("  Secret1  ", "stored-hash")).thenReturn(true);

        StudentLoginResponse response = studentService.login(request);

        assertThat(response.getUsername())
                .isEqualTo(student.getUsername())
                .isNotEqualTo(request.getUsername().trim());
        assertThat(response.getMessage()).isEqualTo("Login successful");
        verify(studentRepository).findByUsername("request-user");
        // The lookup is the repository's only interaction; login performs no persistence.
        verifyNoMoreInteractions(studentRepository);
        verify(passwordEncoder).matches("  Secret1  ", "stored-hash");
        verify(passwordEncoder, never()).encode(anyString());
    }

    @Test
    @ExtendWith(OutputCaptureExtension.class)
    void login_doesNotLogSubmittedPassword(CapturedOutput output) {
        String submittedPassword = "Plaintext-Secret-741";
        StudentLoginRequest request = new StudentLoginRequest();
        request.setUsername("Ada");
        request.setPassword(submittedPassword);
        Student student = new Student("Ada", "Lovelace", "Ada", "stored-hash");

        when(studentRepository.findByUsername("Ada")).thenReturn(java.util.Optional.of(student));
        when(passwordEncoder.matches(submittedPassword, "stored-hash")).thenReturn(true);

        assertThat(studentService.login(request).getUsername()).isEqualTo("Ada");

        assertThat(output.getOut() + output.getErr()).doesNotContain(submittedPassword);
    }

    @Test
    void login_withUnknownUsername_throwsInvalidCredentials() {
        StudentLoginRequest request = new StudentLoginRequest();
        request.setUsername("unknown");
        request.setPassword("Password1");
        when(studentRepository.findByUsername("unknown")).thenReturn(java.util.Optional.empty());

        assertThatThrownBy(() -> studentService.login(request))
                .isInstanceOf(InvalidCredentialsException.class);
        verify(passwordEncoder, never()).matches(anyString(), anyString());
    }

    @Test
    void login_withWrongPassword_throwsInvalidCredentials() {
        StudentLoginRequest request = new StudentLoginRequest();
        request.setUsername("Ada");
        request.setPassword("Wrong1");
        Student student = new Student("Ada", "Lovelace", "Ada", "stored-hash");
        when(studentRepository.findByUsername("Ada")).thenReturn(java.util.Optional.of(student));
        when(passwordEncoder.matches("Wrong1", "stored-hash")).thenReturn(false);

        assertThatThrownBy(() -> studentService.login(request))
                .isInstanceOf(InvalidCredentialsException.class);
    }

    @Test
    void login_withMissingUsername_throwsFieldSpecificValidation() {
        StudentLoginRequest request = new StudentLoginRequest();
        request.setPassword("Password1");

        assertThatThrownBy(() -> studentService.login(request))
                .isInstanceOf(RegistrationValidationException.class)
                .hasMessage("username is required");
    }

    @Test
    void login_withTrimEmptyUsername_throwsFieldSpecificValidation() {
        StudentLoginRequest request = new StudentLoginRequest();
        request.setUsername("   ");
        request.setPassword("Password1");

        assertThatThrownBy(() -> studentService.login(request))
                .isInstanceOf(RegistrationValidationException.class)
                .hasMessage("username is required");
    }

    @Test
    void login_withMissingPassword_throwsFieldSpecificValidation() {
        StudentLoginRequest request = new StudentLoginRequest();
        request.setUsername("Ada");

        assertThatThrownBy(() -> studentService.login(request))
                .isInstanceOf(RegistrationValidationException.class)
                .hasMessage("password is required");
    }

    @Test
    void login_withWhitespaceOnlyPassword_throwsFieldSpecificValidation() {
        StudentLoginRequest request = new StudentLoginRequest();
        request.setUsername("Ada");
        request.setPassword("   ");

        assertThatThrownBy(() -> studentService.login(request))
                .isInstanceOf(RegistrationValidationException.class)
                .hasMessage("password is required");
    }

    /**
     * Test-only subclass to make the generated id observable, since
     * {@link Student} exposes no setter for it outside JPA.
     */
    private static final class StudentWithId extends Student {
        private final Long id;

        StudentWithId(Student source, Long id) {
            super(source.getFirstName(), source.getLastName(), source.getUsername(), source.getPasswordHash());
            this.id = id;
        }

        @Override
        public Long getId() {
            return id;
        }
    }
}
