package com.codearena.service;

import jakarta.enterprise.context.ApplicationScoped;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe, in-memory rate limiter for class join-code attempts (per user and per client IP).
 * Mirrors LoginRateLimiter: 5 failed attempts within 15 minutes locks further attempts for 15 minutes (HTTP 429).
 */
@ApplicationScoped
public class JoinRateLimiter {

    public static final int MAX_FAILURES = 5;
    public static final Duration WINDOW = Duration.ofMinutes(15);
    public static final Duration LOCKOUT = Duration.ofMinutes(15);

    private final ConcurrentHashMap<String, AttemptState> states = new ConcurrentHashMap<>();
    private final Clock clock;

    public JoinRateLimiter() {
        this(Clock.systemUTC());
    }

    public JoinRateLimiter(Clock clock) {
        this.clock = clock;
    }

    public boolean isBlocked(String username, String clientIp) {
        Instant now = clock.instant();
        cleanupOldEntries(now);
        return isKeyBlocked(userKey(username), now) || isKeyBlocked(ipKey(clientIp), now);
    }

    public void recordFailure(String username, String clientIp) {
        Instant now = clock.instant();
        recordKeyFailure(userKey(username), now);
        recordKeyFailure(ipKey(clientIp), now);
    }

    public void reset(String username, String clientIp) {
        if (username != null && !username.isBlank()) {
            states.remove(userKey(username));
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

    private static String userKey(String username) {
        if (username == null || username.isBlank()) return null;
        return "user:" + username.trim().toLowerCase();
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
