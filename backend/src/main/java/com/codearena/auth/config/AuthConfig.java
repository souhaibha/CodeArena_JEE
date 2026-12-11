package com.codearena.auth.config;

import jakarta.enterprise.context.ApplicationScoped;

/**
 * Reads runtime security configuration from environment variables with safe dev defaults.
 */
@ApplicationScoped
public class AuthConfig {

    public boolean isCookieSecure() {
        return Boolean.parseBoolean(System.getenv("CODEARENA_COOKIE_SECURE"));
    }

    public String getAllowedOrigin() {
        String origin = System.getenv("CODEARENA_ALLOWED_ORIGIN");
        return (origin == null || origin.isBlank()) ? null : origin.trim();
    }

    public String getBootstrapAdminUsername() {
        return envOrNull("CODEARENA_ADMIN_USERNAME");
    }

    public String getBootstrapAdminEmail() {
        return envOrNull("CODEARENA_ADMIN_EMAIL");
    }

    public String getBootstrapAdminPassword() {
        return envOrNull("CODEARENA_ADMIN_PASSWORD");
    }

    private static String envOrNull(String name) {
        String val = System.getenv(name);
        return (val == null || val.isBlank()) ? null : val.trim();
    }
}
