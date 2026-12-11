package com.codearena.auth.model;

public record MeResponse(
        long id,
        String username,
        String email,
        String role
) {
}
