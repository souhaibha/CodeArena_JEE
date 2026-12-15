package com.codearena.service;

import jakarta.enterprise.context.ApplicationScoped;

import java.security.SecureRandom;
import java.util.Locale;
import java.util.function.Predicate;

/**
 * Generates and formats unambiguous 8-character class join codes (no 0/O/1/I/L).
 */
@ApplicationScoped
public class JoinCodeGenerator {

    public static final String ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
    public static final int CODE_LENGTH = 8;
    private static final int MAX_ATTEMPTS = 32;

    private final SecureRandom random = new SecureRandom();

    public String generate() {
        StringBuilder sb = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }

    public String generateUnique(Predicate<String> existsChecker) {
        for (int attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            String candidate = generate();
            if (existsChecker == null || !existsChecker.test(candidate)) {
                return candidate;
            }
        }
        throw new IllegalStateException("Unable to generate unique join code after " + MAX_ATTEMPTS + " attempts");
    }

    public static String normalize(String rawCode) {
        if (rawCode == null) {
            return "";
        }
        StringBuilder sb = new StringBuilder(rawCode.length());
        for (int i = 0; i < rawCode.length(); i++) {
            char c = rawCode.charAt(i);
            if (c != '-' && !Character.isWhitespace(c)) {
                sb.append(Character.toUpperCase(c));
            }
        }
        return sb.toString();
    }

    public static String formatForDisplay(String rawCode) {
        String normalized = normalize(rawCode);
        if (normalized.length() != CODE_LENGTH) {
            return normalized;
        }
        return normalized.substring(0, 4) + "-" + normalized.substring(4);
    }
}
