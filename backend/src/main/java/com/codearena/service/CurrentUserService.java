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
 * Resolves the authenticated user strictly from the server-side HttpSession or Jakarta Security Principal.
 */
@ApplicationScoped
public class CurrentUserService {

    @Inject
    private SubmissionRepository repository;

    public CurrentUserService() {
    }

    public CurrentUserService(SubmissionRepository repository) {
        this.repository = repository;
    }

    public Optional<User> findOptionalUser(HttpServletRequest request) {
        if (request == null) {
            return Optional.empty();
        }

        // 1. Check HttpSession attributes set by AuthResource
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
            return repository.findUserByUsername(principal.getName());
        }

        return Optional.empty();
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
        if (!matches) {
            throw ServiceException.forbidden("Access denied: requires role " + Arrays.toString(allowedRoles));
        }
        return user;
    }
}
