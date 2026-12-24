package com.backline.account.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.backline.account.service.exception.TooManyAttemptsException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class AttemptLimiterTest {

    private static final Instant NOW = Instant.parse("2026-12-24T10:00:00Z");
    private static final Duration WINDOW = Duration.ofMinutes(15);

    private Clock clock;
    private AttemptLimiter limiter;

    @BeforeEach
    void setUp() {
        clock = mock(Clock.class);
        when(clock.instant()).thenReturn(NOW);
        limiter = new AttemptLimiter(3, WINDOW, 2, clock);
    }

    @Test
    @DisplayName("It blocks the attempt over the limit")
    void testBlocks() {
        attempt("alice", 3);

        assertThrows(TooManyAttemptsException.class, () -> limiter.acquire("alice"));
    }

    @Test
    @DisplayName("It tells how long to wait")
    void testRetryAfter() {
        attempt("alice", 3);
        when(clock.instant()).thenReturn(NOW.plusSeconds(60));

        TooManyAttemptsException ex = assertThrows(TooManyAttemptsException.class, () -> limiter.acquire("alice"));

        assertEquals(Duration.ofMinutes(14), ex.getRetryAfter());
    }

    @Test
    @DisplayName("It allows attempts again after the window")
    void testWindowEnds() {
        attempt("alice", 3);
        when(clock.instant()).thenReturn(NOW.plus(WINDOW));

        assertDoesNotThrow(() -> limiter.acquire("alice"));
    }

    @Test
    @DisplayName("It counts each key apart")
    void testKeysApart() {
        attempt("alice", 3);

        assertDoesNotThrow(() -> limiter.acquire("bob"));
    }

    @Test
    @DisplayName("It starts again after a reset")
    void testReset() {
        attempt("alice", 3);
        limiter.reset("alice");

        assertDoesNotThrow(() -> attempt("alice", 3));
    }

    @Test
    @DisplayName("It forgets the oldest key when it is full")
    void testMaxKeys() {
        attempt("alice", 3);
        attempt("bob", 3);
        attempt("carol", 1);

        assertDoesNotThrow(() -> limiter.acquire("alice"));
    }

    private void attempt(String key, int times) {
        for (int i = 0; i < times; i++) {
            limiter.acquire(key);
        }
    }
}
