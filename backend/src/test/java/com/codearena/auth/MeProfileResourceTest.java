package com.codearena.auth;

import com.codearena.auth.model.ActivityDayDto;
import com.codearena.auth.model.AuthException;
import com.codearena.auth.model.AuthUser;
import com.codearena.auth.model.MeResponse;
import com.codearena.auth.model.PasswordChangeRequest;
import com.codearena.auth.model.ProfileActivityResponse;
import com.codearena.auth.model.ProfileUpdateRequest;
import com.codearena.auth.repository.UserRepository;
import com.codearena.auth.rest.MeProfileResource;
import com.codearena.auth.security.PasswordHasher;
import com.codearena.auth.security.SessionAuthMechanism;
import jakarta.annotation.security.RolesAllowed;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.core.Response;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Method;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MeProfileResourceTest {

    private static final String VALID_PNG =
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

    @Test
    void rolesAllowedRestrictsStrictlyToStudentAndTeacher() throws NoSuchMethodException {
        RolesAllowed classRoles = MeProfileResource.class.getAnnotation(RolesAllowed.class);
        assertNotNull(classRoles);
        Set<String> allowed = Set.of(classRoles.value());
        assertEquals(Set.of("STUDENT", "TEACHER"), allowed);
        assertFalse(allowed.contains("ADMIN"));

        for (String methodName : new String[]{"getProfile", "getActivity", "updateProfile", "changePassword"}) {
            Method found = null;
            for (Method m : MeProfileResource.class.getDeclaredMethods()) {
                if (m.getName().equals(methodName)) {
                    found = m;
                    break;
                }
            }
            assertNotNull(found, "Missing method " + methodName);
            RolesAllowed methodRoles = found.getAnnotation(RolesAllowed.class);
            assertNotNull(methodRoles, "Missing @RolesAllowed on " + methodName);
            assertEquals(Set.of("STUDENT", "TEACHER"), Set.of(methodRoles.value()));
        }
    }

    @Test
    void studentCanUpdateUsernameAvatarBioAndPreferredLanguage() {
        UserRepository repo = mock(UserRepository.class);
        PasswordHasher hasher = new PasswordHasher();
        MeProfileResource resource = new MeProfileResource(repo, hasher);

        AuthUser student = new AuthUser(10L, "student", "student@codearena.edu", "hash", "STUDENT", true, null, null, "java");
        AuthUser updated = new AuthUser(10L, "yassir.dev", "student@codearena.edu", "hash", "STUDENT", true, VALID_PNG, "ENSIASD 3A", "python");

        when(repo.findById(10L)).thenReturn(Optional.of(student));
        when(repo.existsByUsernameExcludingId("yassir.dev", 10L)).thenReturn(false);
        when(repo.updateProfile(10L, "yassir.dev", "ENSIASD 3A", VALID_PNG, "python")).thenReturn(updated);

        Response resp = resource.updateProfile(
                new ProfileUpdateRequest("  yassir.dev ", " ENSIASD 3A ", VALID_PNG, "PYTHON"),
                mockSessionRequest(10L)
        );

        assertEquals(200, resp.getStatus());
        MeResponse body = (MeResponse) resp.getEntity();
        assertEquals("yassir.dev", body.username());
        assertEquals("ENSIASD 3A", body.bio());
        assertEquals(VALID_PNG, body.avatarUrl());
        assertEquals("python", body.preferredLanguage());
    }

    @Test
    void teacherCanClearPhotoAndBio() {
        UserRepository repo = mock(UserRepository.class);
        PasswordHasher hasher = new PasswordHasher();
        MeProfileResource resource = new MeProfileResource(repo, hasher);

        AuthUser teacher = new AuthUser(2L, "teacher", "teacher@codearena.edu", "hash", "TEACHER", true, VALID_PNG, "Algorithms", "java");
        AuthUser updated = new AuthUser(2L, "teacher", "teacher@codearena.edu", "hash", "TEACHER", true, null, null, "java");

        when(repo.findById(2L)).thenReturn(Optional.of(teacher));
        when(repo.updateProfile(2L, "teacher", null, null, "java")).thenReturn(updated);

        Response resp = resource.updateProfile(
                new ProfileUpdateRequest("teacher", "   ", "", "java"),
                mockSessionRequest(2L)
        );

        assertEquals(200, resp.getStatus());
        MeResponse body = (MeResponse) resp.getEntity();
        assertNull(body.avatarUrl());
        assertNull(body.bio());
        verify(repo, never()).existsByUsernameExcludingId(anyString(), anyLong());
    }

    @Test
    void adminIsForbiddenEvenWhenAuthenticated() {
        UserRepository repo = mock(UserRepository.class);
        MeProfileResource resource = new MeProfileResource(repo, new PasswordHasher());
        AuthUser admin = new AuthUser(1L, "admin", "admin@codearena.edu", "hash", "ADMIN", true, null, null, "java");

        when(repo.findById(1L)).thenReturn(Optional.of(admin));

        AuthException ex = assertThrows(AuthException.class, () ->
                resource.updateProfile(new ProfileUpdateRequest("admin2", null, null, "java"), mockSessionRequest(1L))
        );
        assertEquals(403, ex.getStatus());
    }

    @Test
    void rejectsDuplicateUsernameWith409() {
        UserRepository repo = mock(UserRepository.class);
        MeProfileResource resource = new MeProfileResource(repo, new PasswordHasher());
        AuthUser student = new AuthUser(10L, "student", "student@codearena.edu", "hash", "STUDENT", true, null, null, "java");

        when(repo.findById(10L)).thenReturn(Optional.of(student));
        when(repo.existsByUsernameExcludingId("taken_user", 10L)).thenReturn(true);

        AuthException ex = assertThrows(AuthException.class, () ->
                resource.updateProfile(new ProfileUpdateRequest("taken_user", null, null, "java"), mockSessionRequest(10L))
        );
        assertEquals(409, ex.getStatus());
    }

    @Test
    void rejectsSvgOrMalformedAvatarAndInvalidUsername() {
        UserRepository repo = mock(UserRepository.class);
        MeProfileResource resource = new MeProfileResource(repo, new PasswordHasher());
        AuthUser student = new AuthUser(10L, "student", "student@codearena.edu", "hash", "STUDENT", true, null, null, "java");
        when(repo.findById(10L)).thenReturn(Optional.of(student));

        AuthException svgEx = assertThrows(AuthException.class, () ->
                resource.updateProfile(
                        new ProfileUpdateRequest("student", null, "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=", "java"),
                        mockSessionRequest(10L)
                )
        );
        assertEquals(400, svgEx.getStatus());

        AuthException shortNameEx = assertThrows(AuthException.class, () ->
                resource.updateProfile(
                        new ProfileUpdateRequest("ab", null, null, "java"),
                        mockSessionRequest(10L)
                )
        );
        assertEquals(400, shortNameEx.getStatus());
    }

    @Test
    void passwordChangeValidatesCurrentPasswordAndHashesNewPassword() {
        UserRepository repo = mock(UserRepository.class);
        PasswordHasher hasher = mock(PasswordHasher.class);
        String existingHash = "stored-pbkdf2-hash";
        AuthUser student = new AuthUser(10L, "student", "student@codearena.edu", existingHash, "STUDENT", true, null, null, "java");

        when(repo.findById(10L)).thenReturn(Optional.of(student));
        when(hasher.verify("wrongPass1".toCharArray(), existingHash)).thenReturn(false);
        when(hasher.verify("student123".toCharArray(), existingHash)).thenReturn(true);
        when(hasher.hash("newStrongPass9".toCharArray())).thenReturn("next-pbkdf2-hash");
        when(repo.updatePasswordHash(10L, "next-pbkdf2-hash")).thenReturn(true);

        MeProfileResource resource = new MeProfileResource(repo, hasher);

        // Wrong current password -> 400
        AuthException wrongCurrent = assertThrows(AuthException.class, () ->
                resource.changePassword(new PasswordChangeRequest("wrongPass1", "newStrongPass9"), mockSessionRequest(10L))
        );
        assertEquals(400, wrongCurrent.getStatus());

        // Same password -> 400
        AuthException samePassword = assertThrows(AuthException.class, () ->
                resource.changePassword(new PasswordChangeRequest("student123", "student123"), mockSessionRequest(10L))
        );
        assertEquals(400, samePassword.getStatus());

        // Valid change -> 204
        Response ok = resource.changePassword(
                new PasswordChangeRequest("student123", "newStrongPass9"),
                mockSessionRequest(10L)
        );
        assertEquals(204, ok.getStatus());
        verify(repo).updatePasswordHash(10L, "next-pbkdf2-hash");
    }

    @Test
    void activityGraphComputesTotalsAndStreaksAccurately() {
        LocalDate today = LocalDate.of(2026, 12, 19);
        List<ActivityDayDto> days = List.of(
                new ActivityDayDto("2026-12-10", 2, 1),
                new ActivityDayDto("2026-12-11", 1, 1),
                new ActivityDayDto("2026-12-12", 4, 2),
                new ActivityDayDto("2026-12-13", 1, 0),
                new ActivityDayDto("2026-12-18", 3, 2),
                new ActivityDayDto("2026-12-19", 2, 1)
        );

        ProfileActivityResponse stats = MeProfileResource.buildActivityResponse(days, today);
        assertEquals(13, stats.totalCount());
        assertEquals(7, stats.acceptedCount());
        assertEquals(6, stats.activeDays());
        assertEquals(2, stats.currentStreak());
        assertEquals(4, stats.longestStreak());

        UserRepository repo = mock(UserRepository.class);
        AuthUser student = new AuthUser(10L, "student", "student@codearena.edu", "hash", "STUDENT", true, null, null, "java");
        when(repo.findById(10L)).thenReturn(Optional.of(student));
        when(repo.listDailySubmissionActivity(10L, 364)).thenReturn(days);

        MeProfileResource resource = new MeProfileResource(repo, mock(PasswordHasher.class));
        Response resp = resource.getActivity(mockSessionRequest(10L));
        assertEquals(200, resp.getStatus());
        ProfileActivityResponse body = (ProfileActivityResponse) resp.getEntity();
        assertEquals(13, body.totalCount());
    }

    private static HttpServletRequest mockSessionRequest(long userId) {
        HttpSession session = mock(HttpSession.class);
        HttpServletRequest request = mock(HttpServletRequest.class);
        when(request.getSession(false)).thenReturn(session);
        when(session.getAttribute(SessionAuthMechanism.SESSION_USER_ID)).thenReturn(userId);
        return request;
    }
}
