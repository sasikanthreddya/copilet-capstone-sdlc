package com.collegemanagement.student;

import com.collegemanagement.student.dto.StudentLoginRequest;
import com.collegemanagement.student.dto.StudentLoginResponse;
import com.collegemanagement.student.dto.StudentRegistrationRequest;
import com.collegemanagement.student.dto.StudentRegistrationResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    @PostMapping("/register")
    public ResponseEntity<StudentRegistrationResponse> register(
            @Valid @RequestBody StudentRegistrationRequest request) {
        StudentRegistrationResponse response = studentService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<StudentLoginResponse> login(
            @Valid @RequestBody StudentLoginRequest request) {
        StudentLoginResponse response = studentService.login(request);
        return ResponseEntity.ok(response);
    }
}
