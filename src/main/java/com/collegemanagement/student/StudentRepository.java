package com.collegemanagement.student;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface StudentRepository extends JpaRepository<Student, Long> {

    boolean existsByUsername(String username);

    Optional<Student> findByUsername(String username);
}
