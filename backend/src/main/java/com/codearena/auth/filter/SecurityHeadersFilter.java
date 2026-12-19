package com.codearena.auth.filter;

import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerResponseContext;
import jakarta.ws.rs.container.ContainerResponseFilter;
import jakarta.ws.rs.ext.Provider;

/**
 * Adds security response headers:
 * - X-Content-Type-Options: nosniff on all /api responses
 * - Cache-Control: no-store on all /api/auth responses
 */
@Provider
public class SecurityHeadersFilter implements ContainerResponseFilter {

    @Override
    public void filter(ContainerRequestContext requestContext, ContainerResponseContext responseContext) {
        responseContext.getHeaders().putSingle("X-Content-Type-Options", "nosniff");

        String path = requestContext.getUriInfo() != null ? requestContext.getUriInfo().getPath() : "";
        if (path != null && (path.equals("auth")
                || path.startsWith("auth/")
                || path.startsWith("/auth/")
                || path.equals("me/profile")
                || path.startsWith("me/profile/")
                || path.startsWith("/me/profile"))) {
            responseContext.getHeaders().putSingle("Cache-Control", "no-store");
        }
    }
}
