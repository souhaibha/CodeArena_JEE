package com.codearena.service;

import com.codearena.model.Role;
import com.codearena.model.User;
import com.codearena.repository.SubmissionRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;

import java.security.Principal;
import java.util.Arrays;
import java.util.Optional;

/**
 * Current-user resolver & B2 stub (Section 11.2 & 11.3).
 * Seamlessly integrates with Person A's session/security authentication once A8 is merged,
 * while supporting dev fallback headers (X-Dev-User / X-Dev-Role) and seeded accounts before A8.
 */
@ApplicationScoped
public class CurrentUserService {

    @Inject
    private SubmissionRepository repository;

    public Optional<User> findOptionalUser(HttpServletRequest request) {
        if (request != null) {
            // 1. Check HttpSession attributes set by Person A's AuthResource (A8)
            HttpSession session = request.getSession(false);
            if (session != null) {
                Object sessionUser = session.getAttribute("user");
                if (sessionUser instanceof User u && u.getId() != null) {
                    return repository.findUserById(u.getId());
                }
                if (sessionUser instanceof String username) {
                    return repository.findUserByUsername(username);
                }
                Object userIdAttr = session.getAttribute("userId");
                if (userIdAttr instanceof Number num) {
                    return repository.findUserById(num.longValue());
                }
                Object usernameAttr = session.getAttribute("username");
                if (usernameAttr instanceof String username) {
                    return repository.findUserByUsername(username);
                }
            }

            // 2. Check Jakarta Security Principal
            Principal principal = request.getUserPrincipal();
            if (principal != null && principal.getName() != null && !principal.getName().isBlank()
                    && !"anonymous".equalsIgnoreCase(principal.getName())) {
                Optional<User> byPrincipal = repository.findUserByUsername(principal.getName());
                if (byPrincipal.isPresent()) {
                    return byPrincipal;
                }
            }

            // 3. Dev stub headers (for testing Student / Teacher / Admin flows before A8 is merged)
            String devUsername = request.getHeader("X-Dev-User");
            if (devUsername != null && !devUsername.isBlank()) {
                Optional<User> byHeader = repository.findUserByUsername(devUsername.trim());
                if (byHeader.isPresent()) {
                    return byHeader;
                }
            }

            String devRole = request.getHeader("X-Dev-Role");
            if (devRole != null && !devRole.isBlank()) {
                try {
                    Role role = Role.valueOf(devRole.trim().toUpperCase());
                    Optional<User> byRole = repository.findFirstUserByRole(role);
                    if (byRole.isPresent()) {
                        return byRole;
                    }
                } catch (IllegalArgumentException ignored) {
                }
            }
        }

        // 4. Default B2 stub fallback: seeded student account
        return repository.findUserByUsername("student")
                .or(() -> repository.findFirstUserByRole(Role.CANDIDATE));
    }

    public User requireUser(HttpServletRequest request) {
        User user = findOptionalUser(request)
                .orElseThrow(() -> ServiceException.unauthorized("Authentication required"));
        if (!user.isActive()) {
            throw ServiceException.forbidden("Your account has been deactivated");
        }
        return user;
    }

    public User requireRole(HttpServletRequest request, Role... allowedRoles) {
        User user = requireUser(request);
        boolean matches = Arrays.stream(allowedRoles).anyMatch(r -> r == user.getRole());
        if (matches) {
            return user;
        }
        // In dev stub mode (no active HttpSession/Principal yet and no explicit X-Dev-Role header),
        // fall back to the seeded user for the requested role if explicitly absent, otherwise 403.
        if (isExplicitlyAuthenticated(request)) {
            throw ServiceException.forbidden("Access denied: requires role " + Arrays.toString(allowedRoles));
        }
        for (Role role : allowedRoles) {
            Optional<User> stub = repository.findFirstUserByRole(role);
            if (stub.isPresent()) {
                return stub.get();
            }
        }
        throw ServiceException.forbidden("Access denied: requires role " + Arrays.toString(allowedRoles));
    }

    private boolean isExplicitlyAuthenticated(HttpServletRequest request) {
        if (request == null) {
            return false;
        }
        HttpSession session = request.getSession(false);
        if (session != null && (session.getAttribute("userId") != null
                || session.getAttribute("user") != null
                || session.getAttribute("username") != null)) {
            return true;
        }
        if (request.getUserPrincipal() != null
                && !"anonymous".equalsIgnoreCase(request.getUserPrincipal().getName())) {
            return true;
        }
        return request.getHeader("X-Dev-Role") != null || request.getHeader("X-Dev-User") != null;
    }
}
