package com.codearena.auth.model;

public record LoginRequest(
        String login,
        String password
) {
}
