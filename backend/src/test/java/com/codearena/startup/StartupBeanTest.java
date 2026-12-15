package com.codearena.startup;

import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.SubmissionRepository;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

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
        User existing = new User("teacher", "teacher@codearena.edu", "hash", Role.STUDENT);
        existing.setId(7L);
        MemoryUsers repository = new MemoryUsers(existing);
        StartupBean startup = new StartupBean();
        Field field = StartupBean.class.getDeclaredField("submissionRepository");
        field.setAccessible(true);
        field.set(startup, repository);

        User seeded = startup.ensureDemoTeacher("teacher", "teacher@codearena.edu", "teacher123");

        assertSame(existing, seeded);
        assertEquals(Role.TEACHER, seeded.getRole());
        assertEquals(1, repository.saveCalls);
    }

    @Test
    void demoTeacherSeedDoesNotPromoteAnUnrelatedUsernameCollision() throws Exception {
        User existing = new User("teacher", "someone-else@example.test", "hash", Role.STUDENT);
        MemoryUsers repository = new MemoryUsers(existing);
        StartupBean startup = new StartupBean();
        Field field = StartupBean.class.getDeclaredField("submissionRepository");
        field.setAccessible(true);
        field.set(startup, repository);

        assertThrows(IllegalStateException.class,
                () -> startup.ensureDemoTeacher("teacher", "teacher@codearena.edu", "teacher123"));
        assertEquals(Role.STUDENT, existing.getRole());
        assertEquals(0, repository.saveCalls);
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
