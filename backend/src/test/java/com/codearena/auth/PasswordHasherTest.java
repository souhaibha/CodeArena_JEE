package com.codearena.auth;

import com.codearena.auth.security.PasswordHasher;
import jakarta.security.enterprise.identitystore.Pbkdf2PasswordHash;
import org.junit.jupiter.api.Test;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class PasswordHasherTest {

    @Test
    void hashAndVerifyRoundTripAndRejectsWrongPassword() {
        Pbkdf2PasswordHash jceHash = new Pbkdf2PasswordHash() {
            private String algorithm = PasswordHasher.ALGORITHM;
            private int iterations = PasswordHasher.ITERATIONS;
            private int saltBytes = PasswordHasher.SALT_SIZE_BYTES;
            private int keyBytes = PasswordHasher.KEY_SIZE_BYTES;
            private final SecureRandom random = new SecureRandom();

            @Override
            public void initialize(Map<String, String> parameters) {
                assertEquals(PasswordHasher.ALGORITHM, parameters.get("Pbkdf2PasswordHash.Algorithm"));
                assertEquals(String.valueOf(PasswordHasher.ITERATIONS), parameters.get("Pbkdf2PasswordHash.Iterations"));
                assertEquals(String.valueOf(PasswordHasher.SALT_SIZE_BYTES), parameters.get("Pbkdf2PasswordHash.SaltSizeBytes"));
                assertEquals(String.valueOf(PasswordHasher.KEY_SIZE_BYTES), parameters.get("Pbkdf2PasswordHash.KeySizeBytes"));
            }

            @Override
            public String generate(char[] password) {
                byte[] salt = new byte[saltBytes];
                random.nextBytes(salt);
                byte[] dk = derive(password, salt, iterations, keyBytes * 8);
                return algorithm + ":" + iterations + ":"
                        + Base64.getEncoder().encodeToString(salt) + ":"
                        + Base64.getEncoder().encodeToString(dk);
            }

            @Override
            public boolean verify(char[] password, String hashedPassword) {
                String[] parts = hashedPassword.split(":");
                int it = Integer.parseInt(parts[1]);
                byte[] salt = Base64.getDecoder().decode(parts[2]);
                byte[] expected = Base64.getDecoder().decode(parts[3]);
                byte[] actual = derive(password, salt, it, expected.length * 8);
                return MessageDigest.isEqual(expected, actual);
            }

            private byte[] derive(char[] pw, byte[] salt, int it, int keyBits) {
                try {
                    PBEKeySpec spec = new PBEKeySpec(pw, salt, it, keyBits);
                    return SecretKeyFactory.getInstance(algorithm).generateSecret(spec).getEncoded();
                } catch (Exception e) {
                    throw new IllegalStateException(e);
                }
            }
        };

        PasswordHasher hasher = new PasswordHasher(jceHash);
        String stored = hasher.hash("correct-horse-battery".toCharArray());

        assertNotNull(stored);
        assertTrue(hasher.verify("correct-horse-battery".toCharArray(), stored));
        assertFalse(hasher.verify("wrong-password".toCharArray(), stored));
        assertDoesNotThrow(() -> hasher.verifyDummy("any-password".toCharArray()));
    }
}
