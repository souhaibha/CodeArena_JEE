package com.codearena;

import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.SubmissionRepository;
import com.codearena.service.CurrentUserService;
import com.codearena.service.ServiceException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CurrentUserServiceTest {

    @Test
    void anonymousRequestThrows401() {
        CurrentUserService service = new CurrentUserService(new InMemorySubmissionRepo());
        HttpServletRequest req = mock(HttpServletRequest.class);
        when(req.getSession(false)).thenReturn(null);
        when(req.getUserPrincipal()).thenReturn(null);

        ServiceException ex = assertThrows(ServiceException.class, () -> service.requireUser(req));
        assertEquals(401, ex.getStatus().getStatusCode());
    }

    @Test
    void studentOnAdminEndpointThrows403() {
        User student = new User("student", "student@codearena.edu", "hash", Role.STUDENT);
        student.setId(1L);
        student.setActive(true);

        CurrentUserService service = new CurrentUserService(new InMemorySubmissionRepo(student));
        HttpSession session = mock(HttpSession.class);
        when(session.getAttribute("userId")).thenReturn(1L);

        HttpServletRequest req = mock(HttpServletRequest.class);
        when(req.getSession(false)).thenReturn(session);

        ServiceException ex = assertThrows(ServiceException.class, () -> service.requireRole(req, Role.ADMIN));
        assertEquals(403, ex.getStatus().getStatusCode());
    }

    @Test
    void xDevRoleAndXDevUserHeadersChangeNothing() {
        User student = new User("student", "student@codearena.edu", "hash", Role.STUDENT);
        student.setId(1L);
        User admin = new User("admin", "admin@codearena.edu", "hash", Role.ADMIN);
        admin.setId(2L);

        CurrentUserService service = new CurrentUserService(new InMemorySubmissionRepo(student, admin));

        // Anonymous request with X-Dev-Role: ADMIN and X-Dev-User: admin still throws 401
        HttpServletRequest anonReq = mock(HttpServletRequest.class);
        when(anonReq.getSession(false)).thenReturn(null);
        when(anonReq.getUserPrincipal()).thenReturn(null);
        when(anonReq.getHeader("X-Dev-Role")).thenReturn("ADMIN");
        when(anonReq.getHeader("X-Dev-User")).thenReturn("admin");

        ServiceException anonEx = assertThrows(ServiceException.class, () -> service.requireUser(anonReq));
        assertEquals(401, anonEx.getStatus().getStatusCode());

        // Authenticated STUDENT with X-Dev-Role: ADMIN still throws 403 on ADMIN check
        HttpSession studentSession = mock(HttpSession.class);
        when(studentSession.getAttribute("userId")).thenReturn(1L);
        HttpServletRequest studentReq = mock(HttpServletRequest.class);
        when(studentReq.getSession(false)).thenReturn(studentSession);
        when(studentReq.getHeader("X-Dev-Role")).thenReturn("ADMIN");
        when(studentReq.getHeader("X-Dev-User")).thenReturn("admin");

        ServiceException roleEx = assertThrows(ServiceException.class, () -> service.requireRole(studentReq, Role.ADMIN));
        assertEquals(403, roleEx.getStatus().getStatusCode());
    }

    private static final class InMemorySubmissionRepo extends SubmissionRepository {
        private final Map<Long, User> byId;
        private final Map<String, User> byUsername;

        private InMemorySubmissionRepo(User... users) {
            Map<Long, User> idMap = new java.util.HashMap<>();
            Map<String, User> nameMap = new java.util.HashMap<>();
            for (User u : users) {
                idMap.put(u.getId(), u);
                nameMap.put(u.getUsername(), u);
            }
            this.byId = idMap;
            this.byUsername = nameMap;
        }

        @Override
        public Optional<User> findUserById(Long id) {
            return Optional.ofNullable(byId.get(id));
        }

        @Override
        public Optional<User> findUserByUsername(String username) {
            return Optional.ofNullable(byUsername.get(username));
        }
    }
}
