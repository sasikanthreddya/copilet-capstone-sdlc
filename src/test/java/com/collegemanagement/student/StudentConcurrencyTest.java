package com.collegemanagement.student;

import com.collegemanagement.student.dto.StudentRegistrationRequest;
import com.collegemanagement.student.exception.UsernameTakenException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.util.List;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * NFR-3 / AC-6: two concurrent registrations for the same username must
 * resolve to exactly one success, with the DB unique constraint (not just
 * the service-level pre-check) as the real guard against the race.
 */
@SpringBootTest
class StudentConcurrencyTest {

    @Autowired
    private StudentService studentService;

    @Autowired
    private StudentRepository studentRepository;

    @BeforeEach
    void cleanDatabase() {
        studentRepository.deleteAll();
    }

    private StudentRegistrationRequest requestFor(String username) {
        return StudentTestFixtures.request(username, StudentTestFixtures.VALID_PASSWORD, StudentTestFixtures.VALID_PASSWORD);
    }

    @Test
    void concurrentRegistrations_withSameUsername_exactlyOneSucceeds() throws Exception {
        String username = "racer";
        CountDownLatch readyLatch = new CountDownLatch(2);
        CountDownLatch startLatch = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);

        Callable<Boolean> attempt = () -> {
            readyLatch.countDown();
            startLatch.await();
            try {
                studentService.register(requestFor(username));
                return true;
            } catch (UsernameTakenException e) {
                return false;
            }
        };

        try {
            List<Future<Boolean>> futures = List.of(
                    executor.submit(attempt),
                    executor.submit(attempt));

            readyLatch.await(5, TimeUnit.SECONDS);
            startLatch.countDown();

            long successCount = futures.stream()
                    .map(f -> {
                        try {
                            return f.get(10, TimeUnit.SECONDS);
                        } catch (Exception e) {
                            throw new RuntimeException(e);
                        }
                    })
                    .filter(Boolean::booleanValue)
                    .count();

            assertThat(successCount).isEqualTo(1);
            assertThat(studentRepository.existsByUsername(username)).isTrue();
        } finally {
            executor.shutdownNow();
        }
    }
}
