package com.codearena.auth;

import com.codearena.auth.model.AuthException;
import com.codearena.auth.security.InputValidator;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class InputValidatorTest {

    @Test
    void acceptsValidInputAndNormalizesEmail() {
        var res = InputValidator.validateRegistration("  yassine.bennani  ", "  Y.Bennani@ENSIASD.ac.ma ", "password123");
        assertEquals("yassine.bennani", res.username());
        assertEquals("y.bennani@ensiasd.ac.ma", res.email());
        assertEquals("password123", res.password());
    }

    @Test
    void rejectsInvalidUsernameEmailAndPassword() {
        assertThrows(AuthException.class, () -> InputValidator.validateRegistration("ab", "a@b.com", "password123"));
        assertThrows(AuthException.class, () -> InputValidator.validateRegistration("bad user!", "a@b.com", "password123"));
        assertThrows(AuthException.class, () -> InputValidator.validateRegistration("valid_user", "not-an-email", "password123"));
        assertThrows(AuthException.class, () -> InputValidator.validateRegistration("valid_user", "a@b.com", "short"));
        assertThrows(AuthException.class, () -> InputValidator.validateRegistration("valid_user", "a@b.com", "x".repeat(129)));
    }
}
