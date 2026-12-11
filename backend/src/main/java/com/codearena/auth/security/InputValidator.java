package com.codearena.auth.security;

import com.codearena.auth.model.AuthException;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Pattern;

/**
 * Validates registration and login inputs.
 */
public final class InputValidator {

    private static final Pattern USERNAME_PATTERN = Pattern.compile("^[A-Za-z0-9._-]{3,30}$");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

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

    public record ValidatedRegistration(String username, String email, String password) {
    }
}
