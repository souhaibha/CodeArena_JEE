package com.codearena.auth.model;

public record AuthUser(
        long id,
        String username,
        String email,
        String passwordHash,
        String role,
        boolean active
) {
}
