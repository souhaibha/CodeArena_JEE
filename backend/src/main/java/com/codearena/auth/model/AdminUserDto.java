package com.codearena.auth.model;

public record AdminUserDto(
        long id,
        String username,
        String email,
        String role,
        boolean active,
        long submissionsCount,
        String createdAt
) {
}
