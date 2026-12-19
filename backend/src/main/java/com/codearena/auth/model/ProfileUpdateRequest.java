package com.codearena.auth.model;

public record ProfileUpdateRequest(
        String username,
        String bio,
        String avatarUrl,
        String preferredLanguage
) {
}
