package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.account.domain.RefreshToken;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class RefreshTokenExpiryTest {

    private final RefreshToken token = new RefreshToken(
            UUID.randomUUID(), UUID.randomUUID(), "hash", Instant.parse("2030-01-15T10:00:00Z"));

    @Test
    @DisplayName("It is valid before its expiry")
    void testBeforeExpiry() {
        assertFalse(token.isExpired(Instant.parse("2030-01-15T09:59:59Z")));
    }

    @Test
    @DisplayName("It expires at its expiry instant")
    void testAtExpiry() {
        assertTrue(token.isExpired(Instant.parse("2030-01-15T10:00:00Z")));
    }

    @Test
    @DisplayName("It keeps the first revocation instant")
    void testRevokeTwice() {
        token.revoke(Instant.parse("2030-01-02T10:00:00Z"));
        token.revoke(Instant.parse("2030-01-03T10:00:00Z"));

        assertEquals(Instant.parse("2030-01-02T10:00:00Z"), token.getRevokedAt());
    }
}