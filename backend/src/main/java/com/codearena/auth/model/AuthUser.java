package com.codearena.auth.model;

public record AuthUser(
        long id,
        String username,
        String email,
        String passwordHash,
        String role,
        boolean active,
        String avatarUrl,
        String bio,
        String preferredLanguage
) {
    public AuthUser(long id, String username, String email, String passwordHash, String role, boolean active) {
        this(id, username, email, passwordHash, role, active, null, null, "java");
    }
}
