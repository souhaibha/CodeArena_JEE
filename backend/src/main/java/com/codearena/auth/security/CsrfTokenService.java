package com.codearena.auth.security;

import com.codearena.auth.config.AuthConfig;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Manages Angular-compatible XSRF-TOKEN cookies (32 random bytes, Base64URL,
 * stored in HttpSession, readable by JavaScript, Path=/, SameSite=Lax).
 */
@ApplicationScoped
public class CsrfTokenService {

    public static final String SESSION_CSRF_ATTR = "codearena.csrf.token";
    public static final String COOKIE_NAME = "XSRF-TOKEN";
    public static final String HEADER_NAME = "X-XSRF-TOKEN";

    private static final SecureRandom RANDOM = new SecureRandom();

    @Inject
    private AuthConfig authConfig;

    public CsrfTokenService() {
    }

    public CsrfTokenService(AuthConfig authConfig) {
        this.authConfig = authConfig;
    }

    public String ensureToken(HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(true);
        Object existing = session.getAttribute(SESSION_CSRF_ATTR);
        String token = (existing instanceof String s && !s.isBlank()) ? s : generateToken();
        session.setAttribute(SESSION_CSRF_ATTR, token);
        writeCookie(response, token);
        return token;
    }

    public String rotateToken(HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(true);
        String token = generateToken();
        session.setAttribute(SESSION_CSRF_ATTR, token);
        writeCookie(response, token);
        return token;
    }

    public void clearCookie(HttpServletResponse response) {
        boolean secure = authConfig != null && authConfig.isCookieSecure();
        StringBuilder sb = new StringBuilder();
        sb.append(COOKIE_NAME).append("=; Path=/; Max-Age=0; SameSite=Lax");
        if (secure) {
            sb.append("; Secure");
        }
        response.addHeader("Set-Cookie", sb.toString());
    }

    public boolean isValid(HttpServletRequest request, String headerToken) {
        if (headerToken == null || headerToken.isBlank()) {
            return false;
        }
        HttpSession session = request.getSession(false);
        if (session == null) {
            return false;
        }
        Object attr = session.getAttribute(SESSION_CSRF_ATTR);
        if (!(attr instanceof String sessionToken) || sessionToken.isBlank()) {
            return false;
        }
        return MessageDigest.isEqual(
                sessionToken.getBytes(StandardCharsets.UTF_8),
                headerToken.getBytes(StandardCharsets.UTF_8)
        );
    }

    private void writeCookie(HttpServletResponse response, String token) {
        boolean secure = authConfig != null && authConfig.isCookieSecure();
        // Not HttpOnly so Angular's HttpClientXsrfModule can read XSRF-TOKEN and echo X-XSRF-TOKEN.
        StringBuilder sb = new StringBuilder();
        sb.append(COOKIE_NAME).append('=').append(token).append("; Path=/; SameSite=Lax");
        if (secure) {
            sb.append("; Secure");
        }
        response.addHeader("Set-Cookie", sb.toString());
    }

    private static String generateToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
