package com.codearena.auth.rest;

import com.codearena.auth.model.ActivityDayDto;
import com.codearena.auth.model.AuthException;
import com.codearena.auth.model.AuthUser;
import com.codearena.auth.model.MeResponse;
import com.codearena.auth.model.PasswordChangeRequest;
import com.codearena.auth.model.ProfileActivityResponse;
import com.codearena.auth.model.ProfileUpdateRequest;
import com.codearena.auth.repository.UserRepository;
import com.codearena.auth.security.InputValidator;
import com.codearena.auth.security.PasswordHasher;
import com.codearena.auth.security.SessionAuthMechanism;
import jakarta.annotation.security.RolesAllowed;
import jakarta.inject.Inject;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.ws.rs.Consumes;
import jakarta.ws.rs.GET;
import jakarta.ws.rs.PATCH;
import jakarta.ws.rs.POST;
import jakarta.ws.rs.Path;
import jakarta.ws.rs.Produces;
import jakarta.ws.rs.core.Context;
import jakarta.ws.rs.core.MediaType;
import jakarta.ws.rs.core.Response;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Self-service profile personalization endpoints strictly reserved for
 * STUDENT and TEACHER accounts (excluded for ADMIN).
 */
@Path("/me/profile")
@Produces(MediaType.APPLICATION_JSON)
@RolesAllowed({"STUDENT", "TEACHER"})
public class MeProfileResource {

    private static final Set<String> ALLOWED_ROLES = Set.of("STUDENT", "TEACHER");

    @Inject
    private UserRepository userRepository;

    @Inject
    private PasswordHasher passwordHasher;

    public MeProfileResource() {
    }

    public MeProfileResource(UserRepository userRepository, PasswordHasher passwordHasher) {
        this.userRepository = userRepository;
        this.passwordHasher = passwordHasher;
    }

    @GET
    @RolesAllowed({"STUDENT", "TEACHER"})
    public Response getProfile(@Context HttpServletRequest request) {
        AuthUser user = requireAuthorizedUser(request);
        return Response.ok(toMeResponse(user)).build();
    }

    @GET
    @Path("/activity")
    @RolesAllowed({"STUDENT", "TEACHER"})
    public Response getActivity(@Context HttpServletRequest request) {
        AuthUser user = requireAuthorizedUser(request);
        List<ActivityDayDto> days = "TEACHER".equals(user.role())
                ? userRepository.listDailyTeacherActivity(user.id(), 364)
                : userRepository.listDailySubmissionActivity(user.id(), 364);
        return Response.ok(buildActivityResponse(days, LocalDate.now())).build();
    }

    public static ProfileActivityResponse buildActivityResponse(List<ActivityDayDto> days, LocalDate today) {
        int totalCount = 0;
        int acceptedCount = 0;
        Set<LocalDate> activeDates = new HashSet<>();

        for (ActivityDayDto d : days) {
            if (d.count() > 0) {
                totalCount += d.count();
                acceptedCount += d.acceptedCount();
                try {
                    activeDates.add(LocalDate.parse(d.date()));
                } catch (Exception ignored) {
                }
            }
        }

        // Current streak: consecutive days ending today (or yesterday if not yet active today)
        int currentStreak = 0;
        LocalDate cursor = activeDates.contains(today) ? today : today.minusDays(1);
        while (activeDates.contains(cursor)) {
            currentStreak++;
            cursor = cursor.minusDays(1);
        }

        // Longest streak across the 365-day window
        int longestStreak = 0;
        int running = 0;
        LocalDate start = today.minusDays(364);
        for (LocalDate d = start; !d.isAfter(today); d = d.plusDays(1)) {
            if (activeDates.contains(d)) {
                running++;
                if (running > longestStreak) {
                    longestStreak = running;
                }
            } else {
                running = 0;
            }
        }

        return new ProfileActivityResponse(
                totalCount,
                acceptedCount,
                activeDates.size(),
                currentStreak,
                longestStreak,
                days
        );
    }

    @PATCH
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed({"STUDENT", "TEACHER"})
    public Response updateProfile(ProfileUpdateRequest body, @Context HttpServletRequest request) {
        if (body == null) {
            throw new AuthException(400, "Request body is required");
        }
        AuthUser user = requireAuthorizedUser(request);

        String nextUsername = InputValidator.validateUsername(body.username());
        String nextBio = InputValidator.validateBio(body.bio());
        String nextAvatarUrl = InputValidator.validateAvatarDataUrl(body.avatarUrl());
        String nextPreferredLanguage = InputValidator.validatePreferredLanguage(body.preferredLanguage());

        if (!nextUsername.equals(user.username())
                && userRepository.existsByUsernameExcludingId(nextUsername, user.id())) {
            throw new AuthException(409, "Username is already taken");
        }

        AuthUser updated = userRepository.updateProfile(
                user.id(),
                nextUsername,
                nextBio,
                nextAvatarUrl,
                nextPreferredLanguage
        );

        return Response.ok(toMeResponse(updated)).build();
    }

    @POST
    @Path("/password")
    @Consumes(MediaType.APPLICATION_JSON)
    @RolesAllowed({"STUDENT", "TEACHER"})
    public Response changePassword(PasswordChangeRequest body, @Context HttpServletRequest request) {
        if (body == null) {
            throw new AuthException(400, "Request body is required");
        }
        AuthUser user = requireAuthorizedUser(request);

        String currentPassword = body.currentPassword() == null ? "" : body.currentPassword();
        if (currentPassword.isEmpty()) {
            throw new AuthException(400, "Current password is required");
        }
        String newPassword = InputValidator.validatePassword(body.newPassword());

        if (!passwordHasher.verify(currentPassword.toCharArray(), user.passwordHash())) {
            throw new AuthException(400, "Current password is incorrect");
        }
        if (currentPassword.equals(newPassword)) {
            throw new AuthException(400, "New password must be different from current password");
        }

        String nextHash = passwordHasher.hash(newPassword.toCharArray());
        if (!userRepository.updatePasswordHash(user.id(), nextHash)) {
            throw new AuthException(404, "User not found");
        }
        return Response.noContent().build();
    }

    private AuthUser requireAuthorizedUser(HttpServletRequest request) {
        HttpSession session = request != null ? request.getSession(false) : null;
        if (session == null || !(session.getAttribute(SessionAuthMechanism.SESSION_USER_ID) instanceof Long userId)) {
            throw new AuthException(401, "Authentication required");
        }
        AuthUser user = userRepository.findById(userId)
                .filter(AuthUser::active)
                .orElseThrow(() -> new AuthException(401, "Authentication required"));

        if (!ALLOWED_ROLES.contains(user.role())) {
            throw new AuthException(403, "Profile customization is restricted to students and teachers");
        }
        return user;
    }

    private static MeResponse toMeResponse(AuthUser user) {
        return new MeResponse(
                user.id(),
                user.username(),
                user.email(),
                user.role(),
                user.avatarUrl(),
                user.bio(),
                user.preferredLanguage()
        );
    }
}
