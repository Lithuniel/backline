package com.backline.account.service;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.backline.account.domain.AppUser;
import com.backline.account.domain.RefreshToken;
import com.backline.account.repository.AppUserRepository;
import com.backline.account.repository.RefreshTokenRepository;
import com.backline.account.service.exception.InvalidRefreshTokenException;
import com.backline.common.security.JwtProperties;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class RefreshTokenServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-13T12:00:00Z");

    private final UUID userId = UUID.randomUUID();
    private RefreshTokenRepository tokens;
    private RefreshTokenService service;

    @BeforeEach
    void setUp() {
        tokens = mock(RefreshTokenRepository.class);
        AppUserRepository users = mock(AppUserRepository.class);
        when(users.lockById(userId)).thenReturn(Optional.of(mock(AppUser.class)));
        JwtProperties properties = new JwtProperties(
                "unit-test-secret-with-at-least-32-chars", Duration.ofMinutes(15), Duration.ofDays(14));
        service = new RefreshTokenService(tokens, users, properties, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    @DisplayName("It revokes all sessions when a revoked and expired token is reused")
    void testReuseExpired() {
        RefreshToken token = new RefreshToken(userId, UUID.randomUUID(), "hash", NOW.minusSeconds(60));
        token.revoke(NOW.minusSeconds(120));
        when(tokens.findByTokenHash(anyString())).thenReturn(Optional.of(token));

        assertThrows(InvalidRefreshTokenException.class, () -> service.rotate("value"));
        verify(tokens).revokeAllForUser(userId, NOW);
    }

    @Test
    @DisplayName("It revokes all sessions when it loses the rotation race")
    void testLostRace() {
        RefreshToken token = new RefreshToken(userId, UUID.randomUUID(), "hash", NOW.plusSeconds(60));
        when(tokens.findByTokenHash(anyString())).thenReturn(Optional.of(token));
        when(tokens.revokeIfActive(any(), any())).thenReturn(0);

        assertThrows(InvalidRefreshTokenException.class, () -> service.rotate("value"));
        verify(tokens).revokeAllForUser(userId, NOW);
    }
}
