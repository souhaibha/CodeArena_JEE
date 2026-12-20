package com.codearena.auth.security;

import com.codearena.auth.model.UserStatusRole;
import com.codearena.auth.repository.UserRepository;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.security.enterprise.AuthenticationException;
import jakarta.security.enterprise.AuthenticationStatus;
import jakarta.security.enterprise.CallerPrincipal;
import jakarta.security.enterprise.authentication.mechanism.http.HttpAuthenticationMechanism;
import jakarta.security.enterprise.authentication.mechanism.http.HttpMessageContext;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.io.IOException;
import java.util.Optional;
import java.util.Set;

/**
 * Jakarta Security HttpAuthenticationMechanism backed by server-side HttpSession.
 * Re-validates active status and role from PostgreSQL on every authenticated request
 * so bans and role changes take effect immediately.
 */
@ApplicationScoped
public class SessionAuthMechanism implements HttpAuthenticationMechanism {

    public static final String SESSION_USER_ID = "codearena.auth.userId";

    @Inject
    private UserRepository userRepository;

    @Override
    public AuthenticationStatus validateRequest(
            HttpServletRequest request,
            HttpServletResponse response,
            HttpMessageContext context
    ) throws AuthenticationException {
        HttpSession session = request.getSession(false);
        if (session != null && session.getAttribute(SESSION_USER_ID) instanceof Long userId) {
            Optional<UserStatusRole> current = userRepository.findStatusAndRoleById(userId);
            if (current.isEmpty() || !current.get().active()) {
                invalidateSession(request, session);
                boolean banned = current.isPresent() && !current.get().active();
                return sendUnauthorizedJson(response, context, banned ? "ACCOUNT_BANNED" : "Authentication required");
            }
            UserStatusRole user = current.get();
            return context.notifyContainerAboutLogin(
                    new CallerPrincipal(user.username()),
                    Set.of(user.role())
            );
        }

        if (context.isProtected()) {
            return sendUnauthorizedJson(response, context, "Authentication required");
        }
        return context.doNothing();
    }

    private static void invalidateSession(HttpServletRequest request, HttpSession session) {
        try {
            session.invalidate();
        } catch (IllegalStateException ignored) {
        }
        try {
            request.logout();
        } catch (ServletException ignored) {
        }
    }

    private static AuthenticationStatus sendUnauthorizedJson(
            HttpServletResponse response,
            HttpMessageContext context,
            String errorCode
    ) {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        try {
            response.getWriter().write("{\"error\":\"" + errorCode + "\"}");
        } catch (IOException ignored) {
        }
        return AuthenticationStatus.SEND_FAILURE;
    }
}
