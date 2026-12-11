package com.codearena.auth.security;

import jakarta.enterprise.context.ApplicationScoped;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe, in-memory brute-force guard per login identifier and per client IP.
 * After 5 failures within 15 minutes, further attempts are rejected for 15 minutes (HTTP 429).
 */
@ApplicationScoped
public class LoginRateLimiter {

    public static final int MAX_FAILURES = 5;
    public static final Duration WINDOW = Duration.ofMinutes(15);
    public static final Duration LOCKOUT = Duration.ofMinutes(15);

    private final ConcurrentHashMap<String, AttemptState> states = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginRateLimiter() {
        this(Clock.systemUTC());
    }

    public LoginRateLimiter(Clock clock) {
        this.clock = clock;
    }

    public boolean isBlocked(String identifier, String clientIp) {
        Instant now = clock.instant();
        cleanupOldEntries(now);
        return isKeyBlocked(idKey(identifier), now) || isKeyBlocked(ipKey(clientIp), now);
    }

    public void recordFailure(String identifier, String clientIp) {
        Instant now = clock.instant();
        recordKeyFailure(idKey(identifier), now);
        recordKeyFailure(ipKey(clientIp), now);
    }

    public void reset(String identifier, String clientIp) {
        if (identifier != null && !identifier.isBlank()) {
            states.remove(idKey(identifier));
        }
        if (clientIp != null && !clientIp.isBlank()) {
            states.remove(ipKey(clientIp));
        }
    }

    private boolean isKeyBlocked(String key, Instant now) {
        if (key == null) return false;
        AttemptState state = states.get(key);
        if (state == null) return false;
        synchronized (state) {
            if (state.lockedUntil != null) {
                if (now.isBefore(state.lockedUntil)) {
                    return true;
                }
                states.remove(key, state);
                return false;
            }
            return false;
        }
    }

    private void recordKeyFailure(String key, Instant now) {
        if (key == null) return;
        AttemptState state = states.computeIfAbsent(key, k -> new AttemptState(now));
        synchronized (state) {
            if (state.lockedUntil != null && !now.isBefore(state.lockedUntil)) {
                state.windowStart = now;
                state.failures = 0;
                state.lockedUntil = null;
            }
            if (now.isAfter(state.windowStart.plus(WINDOW))) {
                state.windowStart = now;
                state.failures = 0;
            }
            state.failures++;
            state.lastSeen = now;
            if (state.failures >= MAX_FAILURES) {
                state.lockedUntil = now.plus(LOCKOUT);
            }
        }
    }

    private void cleanupOldEntries(Instant now) {
        if (states.size() < 256) {
            return;
        }
        Instant expiry = now.minus(WINDOW.plus(LOCKOUT));
        states.entrySet().removeIf(entry -> {
            AttemptState s = entry.getValue();
            synchronized (s) {
                return s.lastSeen.isBefore(expiry) && (s.lockedUntil == null || !now.isBefore(s.lockedUntil));
            }
        });
    }

    private static String idKey(String identifier) {
        if (identifier == null || identifier.isBlank()) return null;
        return "id:" + identifier.trim().toLowerCase();
    }

    private static String ipKey(String clientIp) {
        if (clientIp == null || clientIp.isBlank()) return null;
        return "ip:" + clientIp.trim();
    }

    private static final class AttemptState {
        Instant windowStart;
        Instant lastSeen;
        int failures;
        Instant lockedUntil;

        AttemptState(Instant now) {
            this.windowStart = now;
            this.lastSeen = now;
        }
    }
}
