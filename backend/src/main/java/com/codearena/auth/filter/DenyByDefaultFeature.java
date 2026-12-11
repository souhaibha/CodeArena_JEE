package com.codearena.auth.filter;

import com.codearena.auth.model.ErrorResponse;
import jakarta.annotation.security.DenyAll;
import jakarta.annotation.security.PermitAll;
import jakarta.annotation.security.RolesAllowed;
import jakarta.ws.rs.container.ContainerRequestContext;
import jakarta.ws.rs.container.ContainerRequestFilter;
import jakarta.ws.rs.container.DynamicFeature;
import jakarta.ws.rs.container.ResourceInfo;
import jakarta.ws.rs.core.FeatureContext;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;
import jakarta.ws.rs.core.SecurityContext;
import jakarta.ws.rs.ext.Provider;

import java.lang.reflect.Method;
import java.util.Arrays;
import java.util.Set;

/**
 * Deny-by-default guard:
 * - Rejects (403) any JAX-RS resource method with no @PermitAll, @RolesAllowed, or @DenyAll.
 * - Enforces @RolesAllowed and @DenyAll with consistent JSON 401/403 responses.
 */
@Provider
public class DenyByDefaultFeature implements DynamicFeature {

    @Override
    public void configure(ResourceInfo resourceInfo, FeatureContext context) {
        Class<?> resourceClass = resourceInfo.getResourceClass();
        Method method = resourceInfo.getResourceMethod();

        if (!hasSecurityAnnotation(resourceClass, method)) {
            context.register(UnannotatedRejectFilter.INSTANCE);
            return;
        }

        if (isDenyAll(resourceClass, method)) {
            context.register(UnannotatedRejectFilter.INSTANCE);
            return;
        }

        RolesAllowed rolesAllowed = findRolesAllowed(resourceClass, method);
        if (rolesAllowed != null) {
            context.register(new RolesAllowedFilter(Set.of(rolesAllowed.value())));
        }
    }

    public static boolean hasSecurityAnnotation(Class<?> resourceClass, Method method) {
        if (method != null && (method.isAnnotationPresent(PermitAll.class)
                || method.isAnnotationPresent(RolesAllowed.class)
                || method.isAnnotationPresent(DenyAll.class))) {
            return true;
        }
        return resourceClass != null && (resourceClass.isAnnotationPresent(PermitAll.class)
                || resourceClass.isAnnotationPresent(RolesAllowed.class)
                || resourceClass.isAnnotationPresent(DenyAll.class));
    }

    private static boolean isDenyAll(Class<?> resourceClass, Method method) {
        if (method != null && method.isAnnotationPresent(DenyAll.class)) {
            return true;
        }
        return method != null
                && !method.isAnnotationPresent(PermitAll.class)
                && !method.isAnnotationPresent(RolesAllowed.class)
                && resourceClass != null
                && resourceClass.isAnnotationPresent(DenyAll.class);
    }

    private static RolesAllowed findRolesAllowed(Class<?> resourceClass, Method method) {
        if (method != null && method.isAnnotationPresent(RolesAllowed.class)) {
            return method.getAnnotation(RolesAllowed.class);
        }
        if (method != null && method.isAnnotationPresent(PermitAll.class)) {
            return null;
        }
        return resourceClass != null ? resourceClass.getAnnotation(RolesAllowed.class) : null;
    }

    public static final class UnannotatedRejectFilter implements ContainerRequestFilter {
        static final UnannotatedRejectFilter INSTANCE = new UnannotatedRejectFilter();

        @Override
        public void filter(ContainerRequestContext requestContext) {
            requestContext.abortWith(Response.status(Response.Status.FORBIDDEN)
                    .type(MediaType.APPLICATION_JSON_TYPE)
                    .entity(new ErrorResponse("Access denied"))
                    .build());
        }
    }

    public static final class RolesAllowedFilter implements ContainerRequestFilter {
        private final Set<String> allowedRoles;

        RolesAllowedFilter(Set<String> allowedRoles) {
            this.allowedRoles = allowedRoles;
        }

        @Override
        public void filter(ContainerRequestContext requestContext) {
            SecurityContext sc = requestContext.getSecurityContext();
            if (sc == null || sc.getUserPrincipal() == null) {
                requestContext.abortWith(Response.status(Response.Status.UNAUTHORIZED)
                        .type(MediaType.APPLICATION_JSON_TYPE)
                        .entity(new ErrorResponse("Authentication required"))
                        .build());
                return;
            }
            boolean hasRole = Arrays.stream(allowedRoles.toArray(String[]::new))
                    .anyMatch(sc::isUserInRole);
            if (!hasRole) {
                requestContext.abortWith(Response.status(Response.Status.FORBIDDEN)
                        .type(MediaType.APPLICATION_JSON_TYPE)
                        .entity(new ErrorResponse("Access denied"))
                        .build());
            }
        }
    }
}
