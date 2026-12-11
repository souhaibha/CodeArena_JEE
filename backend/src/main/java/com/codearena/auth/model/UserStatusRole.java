package com.codearena.auth.model;

public record UserStatusRole(
        long id,
        String username,
        String role,
        boolean active
) {
}
