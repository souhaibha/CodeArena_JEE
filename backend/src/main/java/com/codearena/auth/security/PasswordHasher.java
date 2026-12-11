package com.codearena.auth.security;

import jakarta.annotation.PostConstruct;
import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.security.enterprise.identitystore.Pbkdf2PasswordHash;

import java.util.Map;

/**
 * Wraps Jakarta Security's Pbkdf2PasswordHash with OWASP-recommended parameters:
 * PBKDF2WithHmacSHA512, 210,000 iterations, 32-byte salt, 64-byte derived key.
 * Source: OWASP Password Storage Cheat Sheet (PBKDF2-HMAC-SHA512 >= 210,000 iterations).
 */
@ApplicationScoped
public class PasswordHasher {

    public static final String ALGORITHM = "PBKDF2WithHmacSHA512";
    public static final int ITERATIONS = 210_000;
    public static final int SALT_SIZE_BYTES = 32;
    public static final int KEY_SIZE_BYTES = 64;

    @Inject
    private Pbkdf2PasswordHash passwordHash;

    private volatile String dummyHash;

    public PasswordHasher() {
    }

    public PasswordHasher(Pbkdf2PasswordHash passwordHash) {
        this.passwordHash = passwordHash;
        init();
    }

    @PostConstruct
    public void init() {
        passwordHash.initialize(Map.of(
                "Pbkdf2PasswordHash.Algorithm", ALGORITHM,
                "Pbkdf2PasswordHash.Iterations", String.valueOf(ITERATIONS),
                "Pbkdf2PasswordHash.SaltSizeBytes", String.valueOf(SALT_SIZE_BYTES),
                "Pbkdf2PasswordHash.KeySizeBytes", String.valueOf(KEY_SIZE_BYTES)
        ));
        // Precompute a dummy hash so unknown-user login attempts still incur full PBKDF2 verification time.
        this.dummyHash = passwordHash.generate("dummy-timing-guard-password".toCharArray());
    }

    public String hash(char[] password) {
        return passwordHash.generate(password);
    }

    public boolean verify(char[] password, String storedHash) {
        if (password == null || storedHash == null || storedHash.isBlank()) {
            return false;
        }
        return passwordHash.verify(password, storedHash);
    }

    public void verifyDummy(char[] password) {
        char[] candidate = password != null ? password : new char[0];
        passwordHash.verify(candidate, dummyHash);
    }
}
