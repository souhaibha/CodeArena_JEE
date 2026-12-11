package com.codearena.auth;

import com.codearena.auth.security.LoginRateLimiter;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;

import static org.junit.jupiter.api.Assertions.*;

class LoginRateLimiterTest {

    private static final class MutableClock extends Clock {
        private Instant instant;

        MutableClock(Instant initial) {
            this.instant = initial;
        }

        void advance(Duration d) {
            this.instant = this.instant.plus(d);
        }

        @Override
        public ZoneId getZone() {
            return ZoneId.of("UTC");
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return instant;
        }
    }

    @Test
    void locksOutAfterFiveFailuresAndExpiresAfterFifteenMinutes() {
        MutableClock clock = new MutableClock(Instant.parse("2026-12-11T10:00:00Z"));
        LoginRateLimiter limiter = new LoginRateLimiter(clock);

        for (int i = 0; i < 4; i++) {
            limiter.recordFailure("alice", "10.0.0.1");
            assertFalse(limiter.isBlocked("alice", "10.0.0.1"));
        }

        limiter.recordFailure("alice", "10.0.0.1");
        assertTrue(limiter.isBlocked("alice", "10.0.0.1"));
        assertTrue(limiter.isBlocked("bob", "10.0.0.1"));

        clock.advance(Duration.ofMinutes(14));
        assertTrue(limiter.isBlocked("alice", "10.0.0.1"));

        clock.advance(Duration.ofMinutes(2));
        assertFalse(limiter.isBlocked("alice", "10.0.0.1"));
    }

    @Test
    void resetClearsLockoutAndFailures() {
        MutableClock clock = new MutableClock(Instant.parse("2026-12-11T10:00:00Z"));
        LoginRateLimiter limiter = new LoginRateLimiter(clock);

        for (int i = 0; i < 5; i++) {
            limiter.recordFailure("alice", "10.0.0.1");
        }
        assertTrue(limiter.isBlocked("alice", "10.0.0.1"));

        limiter.reset("alice", "10.0.0.1");
        assertFalse(limiter.isBlocked("alice", "10.0.0.1"));
    }
}
