package com.codearena.auth.rest;

import com.codearena.auth.model.AuthException;
import com.codearena.auth.model.AuthUser;
import com.codearena.auth.model.AuthUserResponse;
import com.codearena.auth.model.LoginRequest;
import com.codearena.auth.model.MeResponse;
import com.codearena.auth.model.RegisterRequest;
import com.codearena.auth.repository.UserRepository;
import com.codearena.auth.security.CsrfTokenService;
import com.codearena.auth.security.InputValidator;
import com.codearena.auth.security.LoginRateLimiter;
import com.codearena.auth.security.PasswordHasher;
import com.codearena.auth.security.SessionAuthMechanism;
import jakarta.annotation.security.PermitAll;
import jakarta.inject.Inject;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.util.Optional;

@Path("/auth")
@Produces(MediaType.APPLICATION_JSON)
public class AuthResource {

    private static final String GENERIC_LOGIN_ERROR = "Invalid username or password.";
    private static final String RATE_LIMIT_ERROR = "Too many failed login attempts. Please wait a few minutes and try again.";

    @Inject
    private UserRepository userRepository;

    @Inject
    private PasswordHasher passwordHasher;

    @Inject
    private LoginRateLimiter rateLimiter;

    @Inject
    private CsrfTokenService csrfTokenService;

    @GET
    @Path("/csrf")
    @PermitAll
    public Response csrf(
            @Context HttpServletRequest request,
            @Context HttpServletResponse response
    ) {
        csrfTokenService.ensureToken(request, response);
        return Response.noContent().build();
    }

    @POST
    @Path("/register")
    @Consumes(MediaType.APPLICATION_JSON)
    @PermitAll
    public Response register(
            RegisterRequest body,
            @Context HttpServletRequest request,
            @Context HttpServletResponse response
    ) {
        if (body == null) {
            throw new AuthException(400, "Request body is required");
        }
        var validated = InputValidator.validateRegistration(
                body.username(),
                body.email(),
                body.password()
        );

        if (userRepository.existsByUsername(validated.username())) {
            throw new AuthException(409, "Username is already taken");
        }
        if (userRepository.existsByEmail(validated.email())) {
            throw new AuthException(409, "Email is already registered");
        }

        String hash = passwordHasher.hash(validated.password().toCharArray());
        // Role is always STUDENT on public registration; any client-supplied role is ignored.
        AuthUser created = userRepository.createUser(
                validated.username(),
                validated.email(),
                hash,
                "STUDENT"
        );

        // Auto-authenticate newly registered student (prevent session fixation + rotate CSRF token)
        if (request != null && response != null) {
            HttpSession session = request.getSession(true);
            request.changeSessionId();
            session.setAttribute(SessionAuthMechanism.SESSION_USER_ID, created.id());
            csrfTokenService.rotateToken(request, response);
        }

        return Response.status(Response.Status.CREATED)
                .entity(new AuthUserResponse(created.id(), created.username(), created.role()))
                .build();
    }

    @POST
    @Path("/login")
    @Consumes(MediaType.APPLICATION_JSON)
    @PermitAll
    public Response login(
            LoginRequest body,
            @Context HttpServletRequest request,
            @Context HttpServletResponse response
    ) {
        String identifier = (body == null || body.login() == null) ? "" : body.login().trim();
        String password = (body == null || body.password() == null) ? "" : body.password();
        String clientIp = resolveClientIp(request);

        if (rateLimiter.isBlocked(identifier, clientIp)) {
            throw new AuthException(429, RATE_LIMIT_ERROR);
        }

        if (identifier.isEmpty() || password.isEmpty()) {
            passwordHasher.verifyDummy(password.toCharArray());
            rateLimiter.recordFailure(identifier, clientIp);
            throw new AuthException(401, GENERIC_LOGIN_ERROR);
        }

        Optional<AuthUser> found = userRepository.findByUsernameOrEmail(identifier);
        if (found.isEmpty()) {
            // Timing-attack mitigation: run full PBKDF2 verification even when user does not exist.
            passwordHasher.verifyDummy(password.toCharArray());
            rateLimiter.recordFailure(identifier, clientIp);
            throw new AuthException(401, GENERIC_LOGIN_ERROR);
        }

        AuthUser user = found.get();
        boolean passwordMatches = passwordHasher.verify(password.toCharArray(), user.passwordHash());
        if (!passwordMatches) {
            rateLimiter.recordFailure(identifier, clientIp);
            throw new AuthException(401, GENERIC_LOGIN_ERROR);
        }
        if (!user.active()) {
            rateLimiter.reset(identifier, clientIp);
            throw new AuthException(403, "ACCOUNT_BANNED");
        }

        rateLimiter.reset(identifier, clientIp);

        HttpSession session = request.getSession(true);
        // Prevent session fixation on login, then rotate CSRF token.
        request.changeSessionId();
        session.setAttribute(SessionAuthMechanism.SESSION_USER_ID, user.id());
        csrfTokenService.rotateToken(request, response);

        return Response.ok(new AuthUserResponse(user.id(), user.username(), user.role())).build();
    }

    @POST
    @Path("/logout")
    @PermitAll
    public Response logout(
            @Context HttpServletRequest request,
            @Context HttpServletResponse response
    ) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            try {
                session.invalidate();
            } catch (IllegalStateException ignored) {
            }
        }
        try {
            request.logout();
        } catch (ServletException ignored) {
        }
        csrfTokenService.clearCookie(response);
        return Response.noContent().build();
    }

    @GET
    @Path("/me")
    @PermitAll
    public Response me(@Context HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        if (session == null || !(session.getAttribute(SessionAuthMechanism.SESSION_USER_ID) instanceof Long userId)) {
            throw new AuthException(401, "Authentication required");
        }
        AuthUser user = userRepository.findById(userId)
                .filter(AuthUser::active)
                .orElseThrow(() -> new AuthException(401, "Authentication required"));

        return Response.ok(new MeResponse(
                user.id(),
                user.username(),
                user.email(),
                user.role(),
                user.avatarUrl(),
                user.bio(),
                user.preferredLanguage()
        )).build();
    }

    private static String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            int comma = forwarded.indexOf(',');
            return (comma > 0 ? forwarded.substring(0, comma) : forwarded).trim();
        }
        return request.getRemoteAddr();
    }
}
