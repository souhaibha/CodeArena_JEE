package com.codearena.startup;

import com.codearena.auth.security.PasswordHasher;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.SubmissionRepository;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class StartupBeanTest {

    @Test
    void demoSeedingIsDisabledWhenFlagIsMissing() {
        assertFalse(StartupBean.isDemoSeedingEnabled(null));
    }

    @Test
    void demoSeedingRequiresTrueFlag() {
        assertTrue(StartupBean.isDemoSeedingEnabled("true"));
        assertTrue(StartupBean.isDemoSeedingEnabled("TRUE"));
        assertFalse(StartupBean.isDemoSeedingEnabled("false"));
        assertFalse(StartupBean.isDemoSeedingEnabled("yes"));
    }

    @Test
    void demoTeacherRoleIsRepairedOnlyForTheReservedDemoIdentity() throws Exception {
        User existing = new User("teacher", StartupBean.DEMO_TEACHER_EMAIL, "hash", Role.STUDENT);
        existing.setId(7L);
        MemoryUsers repository = new MemoryUsers(existing);
        StartupBean startup = createStartupWith(repository, null);

        User seeded = startup.ensureDemoTeacher("teacher", StartupBean.DEMO_TEACHER_EMAIL, StartupBean.DEMO_PASSWORD);

        assertSame(existing, seeded);
        assertEquals(Role.TEACHER, seeded.getRole());
        assertEquals(1, repository.saveCalls);
    }

    @Test
    void legacyDemoAccountsMigrateToOfficialEvaluationCredentials() throws Exception {
        User existingStudent = new User("student", "student@codearena.edu", "old-hash", Role.STUDENT);
        MemoryUsers repository = new MemoryUsers(existingStudent);
        PasswordHasher hasher = mock(PasswordHasher.class);
        when(hasher.hash(any(char[].class))).thenReturn("pbkdf2-hashed-ensiasd2026");
        StartupBean startup = createStartupWith(repository, hasher);

        User updated = startup.ensureDemoAccount(
                "student",
                StartupBean.DEMO_STUDENT_EMAIL,
                "student@codearena.edu",
                StartupBean.DEMO_PASSWORD,
                Role.STUDENT
        );

        assertEquals("ENSIASD@STUDENT.com", updated.getEmail());
        assertEquals("pbkdf2-hashed-ensiasd2026", updated.getPasswordHash());
        verify(hasher).hash("ENSIASD2026".toCharArray());
        assertEquals(1, repository.saveCalls);
    }

    @Test
    void demoTeacherSeedDoesNotPromoteAnUnrelatedUsernameCollision() throws Exception {
        User existing = new User("teacher", "someone-else@example.test", "hash", Role.STUDENT);
        MemoryUsers repository = new MemoryUsers(existing);
        StartupBean startup = createStartupWith(repository, null);

        assertThrows(IllegalStateException.class,
                () -> startup.ensureDemoTeacher("teacher", StartupBean.DEMO_TEACHER_EMAIL, StartupBean.DEMO_PASSWORD));
        assertEquals(Role.STUDENT, existing.getRole());
        assertEquals(0, repository.saveCalls);
    }

    private static StartupBean createStartupWith(MemoryUsers repository, PasswordHasher hasher) throws Exception {
        StartupBean startup = new StartupBean();
        Field repoField = StartupBean.class.getDeclaredField("submissionRepository");
        repoField.setAccessible(true);
        repoField.set(startup, repository);
        if (hasher != null) {
            Field hasherField = StartupBean.class.getDeclaredField("passwordHasher");
            hasherField.setAccessible(true);
            hasherField.set(startup, hasher);
        }
        return startup;
    }

    private static final class MemoryUsers extends SubmissionRepository {
        private final User user;
        private int saveCalls;

        private MemoryUsers(User user) {
            this.user = user;
        }

        @Override
        public Optional<User> findUserByUsername(String username) {
            return user.getUsername().equalsIgnoreCase(username) ? Optional.of(user) : Optional.empty();
        }

        @Override
        public User saveUser(User value) {
            saveCalls++;
            return value;
        }
    }
}
