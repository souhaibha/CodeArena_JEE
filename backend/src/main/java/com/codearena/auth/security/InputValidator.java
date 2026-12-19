package com.codearena.auth.security;

import com.codearena.auth.model.AuthException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

/**
 * Validates registration, login, and profile inputs.
 */
public final class InputValidator {

    private static final Pattern USERNAME_PATTERN = Pattern.compile("^[A-Za-z0-9._-]{3,30}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern AVATAR_DATA_URL_PATTERN =
            Pattern.compile("^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$");
    private static final Set<String> ALLOWED_LANGUAGES = Set.of("java", "python");
    public static final int MAX_BIO_LENGTH = 200;
    public static final int MAX_AVATAR_DATA_URL_LENGTH = 350_000;

    private InputValidator() {
    }

    public static ValidatedRegistration validateRegistration(String rawUsername, String rawEmail, String password) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();

        String username = rawUsername == null ? "" : rawUsername.trim();
        if (!USERNAME_PATTERN.matcher(username).matches()) {
            fieldErrors.put("username", "Username must be 3-30 characters (letters, digits, ., _, -)");
        }

        String email = rawEmail == null ? "" : rawEmail.trim().toLowerCase();
        if (email.isEmpty() || email.length() > 120 || !EMAIL_PATTERN.matcher(email).matches()) {
            fieldErrors.put("email", "Valid email address is required");
        }

        if (password == null || password.length() < 8 || password.length() > 128) {
            fieldErrors.put("password", "Password must be between 8 and 128 characters");
        }

        if (!fieldErrors.isEmpty()) {
            String message = String.join("; ", fieldErrors.values());
            throw new AuthException(400, message);
        }

        return new ValidatedRegistration(username, email, password);
    }

    public static String validateUsername(String rawUsername) {
        String username = rawUsername == null ? "" : rawUsername.trim();
        if (!USERNAME_PATTERN.matcher(username).matches()) {
            throw new AuthException(400, "Username must be 3-30 characters (letters, digits, ., _, -)");
        }
        return username;
    }

    public static String validatePassword(String password) {
        if (password == null || password.length() < 8 || password.length() > 128) {
            throw new AuthException(400, "Password must be between 8 and 128 characters");
        }
        return password;
    }

    public static String validateBio(String rawBio) {
        if (rawBio == null) {
            return null;
        }
        String bio = rawBio.trim();
        if (bio.isEmpty()) {
            return null;
        }
        if (bio.length() > MAX_BIO_LENGTH) {
            throw new AuthException(400, "Bio must be at most " + MAX_BIO_LENGTH + " characters");
        }
        return bio;
    }

    public static String validateAvatarDataUrl(String rawAvatarUrl) {
        if (rawAvatarUrl == null) {
            return null;
        }
        String avatar = rawAvatarUrl.trim();
        if (avatar.isEmpty()) {
            return null;
        }
        if (avatar.length() > MAX_AVATAR_DATA_URL_LENGTH) {
            throw new AuthException(400, "Profile photo is too large (max ~250 KB after compression)");
        }
        if (!AVATAR_DATA_URL_PATTERN.matcher(avatar).matches()) {
            throw new AuthException(400, "Profile photo must be a valid PNG, JPEG, or WebP image");
        }
        return avatar;
    }

    public static String validatePreferredLanguage(String rawLanguage) {
        if (rawLanguage == null || rawLanguage.isBlank()) {
            return "java";
        }
        String normalized = rawLanguage.trim().toLowerCase();
        if (!ALLOWED_LANGUAGES.contains(normalized)) {
            throw new AuthException(400, "Preferred language must be java or python");
        }
        return normalized;
    }

    public record ValidatedRegistration(String username, String email, String password) {
    }
}
