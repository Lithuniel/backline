package com.backline.common.security;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.Duration;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class JwtPropertiesTest {

    private static final Duration ACCESS = Duration.ofMinutes(15);
    private static final Duration REFRESH = Duration.ofDays(14);

    @Test
    @DisplayName("It hides the secret in toString")
    void testToStringHidesSecret() {
        String secret = "s".repeat(40);
        JwtProperties properties = new JwtProperties(secret, ACCESS, REFRESH);

        assertFalse(properties.toString().contains(secret));
    }

    @Test
    @DisplayName("It rejects a short secret without showing it")
    void testShortSecret() {
        String secret = "too-short-secret";
        IllegalArgumentException ex =
                assertThrows(IllegalArgumentException.class, () -> new JwtProperties(secret, ACCESS, REFRESH));

        assertFalse(ex.getMessage().contains(secret));
    }

    @Test
    @DisplayName("It rejects a missing secret")
    void testMissingSecret() {
        assertThrows(IllegalArgumentException.class, () -> new JwtProperties(null, ACCESS, REFRESH));
    }

    @Test
    @DisplayName("It rejects the example secret without showing it")
    void testExampleSecret() {
        String secret = "change-me-to-a-random-secret-of-at-least-32-characters";
        IllegalArgumentException ex =
                assertThrows(IllegalArgumentException.class, () -> new JwtProperties(secret, ACCESS, REFRESH));

        assertFalse(ex.getMessage().contains(secret));
    }
}
