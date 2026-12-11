package com.codearena.auth.filter;

import com.codearena.auth.config.AuthConfig;
import com.codearena.auth.model.ErrorResponse;
import com.codearena.auth.security.CsrfTokenService;
import jakarta.annotation.Priority;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.ws.rs.Priorities;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.ext.Provider;

import java.net.URI;
import java.util.Set;

/**
 * Enforces CSRF token validation (double-submit with session-bound token)
 * on all mutating HTTP methods (including /login and /register) and validates
 * the Origin header when present.
 */
@Provider
@Priority(Priorities.AUTHENTICATION - 10)
public class CsrfAndOriginFilter implements ContainerRequestFilter {

    private static final Set<String> MUTATING_METHODS = Set.of("POST", "PUT", "PATCH", "DELETE");

    @Inject
    private CsrfTokenService csrfTokenService;

    @Inject
    private AuthConfig authConfig;

    @Context
    private HttpServletRequest servletRequest;

    public CsrfAndOriginFilter() {
    }

    public CsrfAndOriginFilter(
            CsrfTokenService csrfTokenService,
            AuthConfig authConfig,
            HttpServletRequest servletRequest
    ) {
        this.csrfTokenService = csrfTokenService;
        this.authConfig = authConfig;
        this.servletRequest = servletRequest;
    }

    @Override
    public void filter(ContainerRequestContext requestContext) {
        String origin = requestContext.getHeaderString("Origin");
        if (origin != null && !origin.isBlank() && !isAllowedOrigin(origin.trim(), requestContext)) {
            abortForbidden(requestContext, "Invalid origin");
            return;
        }

        String method = requestContext.getMethod();
        if (method != null && MUTATING_METHODS.contains(method.toUpperCase())) {
            String headerToken = requestContext.getHeaderString(CsrfTokenService.HEADER_NAME);
            if (!csrfTokenService.isValid(servletRequest, headerToken)) {
                abortForbidden(requestContext, "Invalid or missing CSRF token");
            }
        }
    }

    private boolean isAllowedOrigin(String origin, ContainerRequestContext requestContext) {
        String configured = authConfig != null ? authConfig.getAllowedOrigin() : null;
        if (configured != null) {
            return origin.equalsIgnoreCase(configured);
        }

        URI originUri;
        try {
            originUri = URI.create(origin);
        } catch (IllegalArgumentException e) {
            return false;
        }
        String originHost = formatHostPort(originUri.getHost(), originUri.getPort());
        if (originHost == null) {
            return false;
        }

        String forwardedHost = requestContext.getHeaderString("X-Forwarded-Host");
        if (forwardedHost != null && !forwardedHost.isBlank()) {
            String first = forwardedHost.split(",")[0].trim();
            return originHost.equalsIgnoreCase(first);
        }

        String hostHeader = requestContext.getHeaderString("Host");
        if (hostHeader != null && !hostHeader.isBlank()) {
            String trimmedHost = hostHeader.trim();
            if (originHost.equalsIgnoreCase(trimmedHost)) {
                return true;
            }
            // GitHub Codespaces port-forwarding rewrites Host to localhost:<port> before nginx.
            if ((trimmedHost.startsWith("localhost") || trimmedHost.startsWith("127.0.0.1"))
                    && "https".equalsIgnoreCase(originUri.getScheme())
                    && originHost.endsWith(".app.github.dev")) {
                return true;
            }
            return false;
        }

        URI requestUri = requestContext.getUriInfo() != null ? requestContext.getUriInfo().getBaseUri() : null;
        if (requestUri == null || requestUri.getScheme() == null || requestUri.getHost() == null) {
            return false;
        }
        String expected = buildOrigin(requestUri.getScheme(), requestUri.getHost(), requestUri.getPort());
        return origin.equalsIgnoreCase(expected);
    }

    private static String formatHostPort(String host, int port) {
        if (host == null || host.isBlank()) {
            return null;
        }
        return port == -1 ? host : (host + ":" + port);
    }

    private static String buildOrigin(String scheme, String host, int port) {
        boolean defaultPort = (port == -1)
                || ("http".equalsIgnoreCase(scheme) && port == 80)
                || ("https".equalsIgnoreCase(scheme) && port == 443);
        return defaultPort ? (scheme + "://" + host) : (scheme + "://" + host + ":" + port);
    }

    private static void abortForbidden(ContainerRequestContext ctx, String message) {
        ctx.abortWith(Response.status(Response.Status.FORBIDDEN)
                .type(MediaType.APPLICATION_JSON_TYPE)
                .entity(new ErrorResponse(message))
                .build());
    }
}
