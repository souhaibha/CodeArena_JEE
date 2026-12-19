package com.codearena.auth.model;

public record MeResponse(
        long id,
        String username,
        String email,
        String role,
        String avatarUrl,
        String bio,
        String preferredLanguage
) {
    public MeResponse(long id, String username, String email, String role) {
        this(id, username, email, role, null, null, "java");
    }
}
