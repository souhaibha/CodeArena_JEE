package com.codearena.rest;

import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.SubmissionRepository;
import com.codearena.service.CurrentUserService;
import com.codearena.service.ServiceException;
import jakarta.annotation.security.RolesAllowed;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.security.Principal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class StatsResourceSecurityTest {

    @Test
    void studentGets403FromCreatorStats() throws ReflectiveOperationException {
        CreatorStatsResource resource = new CreatorStatsResource();
        inject(resource, "currentUserService", currentUser(Role.STUDENT, "student"));

        ServiceException error = assertThrows(
                ServiceException.class,
                () -> resource.getStats(requestFor("student"))
        );

        assertEquals(Response.Status.FORBIDDEN, error.getStatus());
    }

    @Test
    void teacherGets403FromAdminStats() throws ReflectiveOperationException {
        AdminStatsResource resource = new AdminStatsResource();
        inject(resource, "currentUserService", currentUser(Role.TEACHER, "teacher"));

        ServiceException error = assertThrows(
                ServiceException.class,
                () -> resource.getStats(requestFor("teacher"))
        );

        assertEquals(Response.Status.FORBIDDEN, error.getStatus());
    }

    @Test
    void statsResourcesDeclareTheirAllowedRoles() {
        assertTrue(java.util.Arrays.asList(
                CreatorStatsResource.class.getAnnotation(RolesAllowed.class).value()
        ).containsAll(java.util.List.of("TEACHER", "ADMIN")));
        assertEquals(
                "ADMIN",
                AdminStatsResource.class.getAnnotation(RolesAllowed.class).value()[0]
        );
    }

    private static CurrentUserService currentUser(Role role, String username) {
        SubmissionRepository repository = mock(SubmissionRepository.class);
        User user = new User(username, username + "@codearena.edu", "hash", role);
        user.setId(1L);
        when(repository.findUserByUsername(username)).thenReturn(Optional.of(user));
        return new CurrentUserService(repository);
    }

    private static HttpServletRequest requestFor(String username) {
        HttpServletRequest request = mock(HttpServletRequest.class);
        Principal principal = () -> username;
        when(request.getUserPrincipal()).thenReturn(principal);
        return request;
    }

    private static void inject(Object target, String fieldName, Object value) throws ReflectiveOperationException {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }
}
