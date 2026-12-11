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
import jakarta.ws.rs.ext.Provider;

import java.lang.reflect.Method;

/**
 * Deny-by-default guard: rejects (403) any JAX-RS resource method that has no
 * @PermitAll, @RolesAllowed, or @DenyAll annotation on itself or its declaring class.
 */
@Provider
public class DenyByDefaultFeature implements DynamicFeature {

    @Override
    public void configure(ResourceInfo resourceInfo, FeatureContext context) {
        if (!hasSecurityAnnotation(resourceInfo.getResourceClass(), resourceInfo.getResourceMethod())) {
            context.register(UnannotatedRejectFilter.INSTANCE);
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
}
