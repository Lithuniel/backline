package com.backline.account.service;

import com.backline.account.service.exception.TooManyAttemptsException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

public class AttemptLimiter {

    private final int maxAttempts;
    private final Duration window;
    private final Clock clock;
    private final Map<String, Attempts> attemptsByKey;

    public AttemptLimiter(int maxAttempts, Duration window, int maxKeys, Clock clock) {
        this.maxAttempts = maxAttempts;
        this.window = window;
        this.clock = clock;
        this.attemptsByKey = new LinkedHashMap<>() {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, Attempts> eldest) {
                return size() > maxKeys;
            }
        };
    }

    public synchronized void acquire(String key) {
        Instant now = clock.instant();
        attemptsByKey.values().removeIf(attempts -> !now.isBefore(attempts.endsAt()));
        Attempts current = attemptsByKey.getOrDefault(key, new Attempts(0, now.plus(window)));
        if (current.count() >= maxAttempts) {
            throw new TooManyAttemptsException(Duration.between(now, current.endsAt()));
        }
        attemptsByKey.put(key, new Attempts(current.count() + 1, current.endsAt()));
    }

    public synchronized void reset(String key) {
        attemptsByKey.remove(key);
    }

    private record Attempts(int count, Instant endsAt) {}
}
