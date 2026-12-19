package com.codearena.auth.model;

public record PasswordChangeRequest(
        String currentPassword,
        String newPassword
) {
}
