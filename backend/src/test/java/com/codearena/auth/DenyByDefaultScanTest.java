package com.codearena.auth;

import com.codearena.auth.filter.DenyByDefaultFeature;
import com.codearena.auth.rest.AdminPingResource;
import com.codearena.auth.rest.AdminUserResource;
import com.codearena.auth.rest.AuthResource;
import com.codearena.auth.rest.MeProfileResource;
import com.codearena.rest.AdminClassResource;
import com.codearena.rest.ClassResource;
import com.codearena.rest.CreatorProblemResource;
import com.codearena.rest.CreatorProgressResource;
import com.codearena.rest.CreatorSubmissionReviewResource;
import com.codearena.rest.MeClassesResource;
import com.codearena.rest.ProblemResource;
import com.codearena.rest.RankingResource;
import com.codearena.rest.SubjectResource;
import jakarta.ws.rs.DELETE;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.PUT;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Method;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class DenyByDefaultScanTest {

    static class UnannotatedResource {
        @GET
        public String open() {
            return "oops";
        }
    }

    @Test
    void everyAuthEndpointMethodHasSecurityAnnotation() {
        List<Class<?>> resources = List.of(AuthResource.class, AdminPingResource.class, AdminUserResource.class,
                MeProfileResource.class, ClassResource.class, AdminClassResource.class, MeClassesResource.class,
                SubjectResource.class, RankingResource.class, ProblemResource.class, CreatorProblemResource.class,
                CreatorProgressResource.class, CreatorSubmissionReviewResource.class);
        for (Class<?> clazz : resources) {
            for (Method m : clazz.getDeclaredMethods()) {
                if (isHttpMethod(m)) {
                    assertTrue(
                            DenyByDefaultFeature.hasSecurityAnnotation(clazz, m),
                            "Missing @PermitAll/@RolesAllowed/@DenyAll on " + clazz.getSimpleName() + "." + m.getName()
                    );
                }
            }
        }
    }

    @Test
    void unannotatedMethodIsRejectedByDefault() throws NoSuchMethodException {
        Method m = UnannotatedResource.class.getDeclaredMethod("open");
        assertFalse(DenyByDefaultFeature.hasSecurityAnnotation(UnannotatedResource.class, m));
    }

    private static boolean isHttpMethod(Method m) {
        return m.isAnnotationPresent(GET.class)
                || m.isAnnotationPresent(POST.class)
                || m.isAnnotationPresent(PUT.class)
                || m.isAnnotationPresent(PATCH.class)
                || m.isAnnotationPresent(DELETE.class);
    }
}
