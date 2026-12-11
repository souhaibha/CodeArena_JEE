package com.codearena.auth.model;

public record AuthUserResponse(
        long id,
        String username,
        String role
) {
}
