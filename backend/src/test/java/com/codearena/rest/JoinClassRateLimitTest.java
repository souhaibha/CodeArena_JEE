package com.codearena.rest;

import com.codearena.dto.ClassDto;
import com.codearena.dto.JoinClassRequest;
import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.service.ClassService;
import com.codearena.service.CurrentUserService;
import com.codearena.service.JoinRateLimiter;
import com.codearena.service.ServiceException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class JoinClassRateLimitTest {

    @Test
    void fifthNotFoundIsRecordedAndNextCorrectCodeGets429() throws Exception {
        Fixture fixture = new Fixture();
        when(fixture.classes.joinByCode(fixture.student, "wrong"))
                .thenThrow(ServiceException.notFound("Invalid or expired join code"));
        when(fixture.classes.joinByCode(fixture.student, "correct"))
                .thenReturn(new ClassDto(1L, "Class", 2L, "Math", 3L, "teacher", null,
                        false, 1, null));

        for (int i = 0; i < JoinRateLimiter.MAX_FAILURES; i++) {
            ServiceException error = assertThrows(ServiceException.class,
                    () -> fixture.resource.joinClass(new JoinClassRequest("wrong"), fixture.request));
            assertEquals(Response.Status.NOT_FOUND, error.getStatus());
        }
        Response blocked = fixture.resource.joinClass(new JoinClassRequest("correct"), fixture.request);
        assertEquals(429, blocked.getStatus());
        verify(fixture.classes, times(JoinRateLimiter.MAX_FAILURES)).joinByCode(fixture.student, "wrong");
        verify(fixture.classes, never()).joinByCode(fixture.student, "correct");
    }

    @Test
    void successfulJoinResetsUserAndIpFailureCounters() throws Exception {
        Fixture fixture = new Fixture();
        when(fixture.classes.joinByCode(fixture.student, "wrong"))
                .thenThrow(ServiceException.notFound("Invalid or expired join code"));
        when(fixture.classes.joinByCode(fixture.student, "correct"))
                .thenReturn(new ClassDto(1L, "Class", 2L, "Math", 3L, "teacher", null,
                        false, 1, null));

        for (int i = 0; i < JoinRateLimiter.MAX_FAILURES - 1; i++) {
            assertEquals(Response.Status.NOT_FOUND.getStatusCode(),
                    assertThrows(ServiceException.class, () -> fixture.resource.joinClass(
                            new JoinClassRequest("wrong"), fixture.request)).getStatus().getStatusCode());
        }
        assertEquals(200, fixture.resource.joinClass(new JoinClassRequest("correct"), fixture.request).getStatus());
        for (int i = 0; i < JoinRateLimiter.MAX_FAILURES; i++) {
            assertEquals(Response.Status.NOT_FOUND.getStatusCode(),
                    assertThrows(ServiceException.class, () -> fixture.resource.joinClass(
                            new JoinClassRequest("wrong"), fixture.request)).getStatus().getStatusCode());
        }
        Response blocked = fixture.resource.joinClass(new JoinClassRequest("correct"), fixture.request);
        assertEquals(429, blocked.getStatus());
    }

    @Test
    void limiterCountsFailuresByUserAndByIpIndependently() {
        JoinRateLimiter limiter = new JoinRateLimiter(Clock.fixed(
                Instant.parse("2026-12-15T12:00:00Z"), ZoneId.of("UTC")));
        for (int i = 0; i < JoinRateLimiter.MAX_FAILURES; i++) {
            limiter.recordFailure("alice", "192.0.2.10");
        }

        assertTrue(limiter.isBlocked("alice", "192.0.2.11"), "same user is limited from a different IP");
        assertTrue(limiter.isBlocked("bob", "192.0.2.10"), "same IP is limited for a different user");
        assertFalse(limiter.isBlocked("bob", "192.0.2.11"), "unrelated user and IP remain available");
    }

    private static final class Fixture {
        private final HttpServletRequest request = mock(HttpServletRequest.class);
        private final ClassService classes = mock(ClassService.class);
        private final CurrentUserService users = mock(CurrentUserService.class);
        private final User student = new User("student", "student@example.test", "hash", Role.STUDENT);
        private final ClassResource resource = new ClassResource();

        private Fixture() throws Exception {
            when(request.getRemoteAddr()).thenReturn("192.0.2.10");
            when(users.requireUser(request)).thenReturn(student);
            setField(resource, "classService", classes);
            setField(resource, "currentUserService", users);
            setField(resource, "joinRateLimiter", new JoinRateLimiter(Clock.fixed(
                    Instant.parse("2026-12-15T12:00:00Z"), ZoneId.of("UTC"))));
        }

        private static void setField(Object target, String name, Object value) throws Exception {
            Field field = target.getClass().getDeclaredField(name);
            field.setAccessible(true);
            field.set(target, value);
        }
    }
}
