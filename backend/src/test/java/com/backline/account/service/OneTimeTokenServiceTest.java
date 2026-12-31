package com.backline.account.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.backline.account.domain.TokenPurpose;
import com.backline.account.domain.UserToken;
import com.backline.account.repository.UserTokenRepository;
import com.backline.account.service.exception.InvalidTokenException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

class OneTimeTokenServiceTest {

    private static final Instant NOW = Instant.parse("2026-12-31T12:00:00Z");
    private static final TokenPurpose PURPOSE = TokenPurpose.PASSWORD_RESET;

    private final UUID userId = UUID.randomUUID();
    private UserTokenRepository tokens;
    private OneTimeTokenService service;

    @BeforeEach
    void setUp() {
        tokens = mock(UserTokenRepository.class);
        service = new OneTimeTokenService(tokens, Clock.fixed(NOW, ZoneOffset.UTC));
    }

    @Test
    @DisplayName("It stores only the hash and keeps the previous tokens")
    void testIssue() {
        String value = service.issue(userId, PURPOSE, Duration.ofHours(1));

        ArgumentCaptor<UserToken> saved = ArgumentCaptor.forClass(UserToken.class);
        verify(tokens, never()).invalidateAll(any(), any(), any());
        verify(tokens).save(saved.capture());
        assertNotEquals(value, saved.getValue().getTokenHash());
        assertEquals(SecretTokens.hash(value), saved.getValue().getTokenHash());
        assertEquals(NOW.plus(Duration.ofHours(1)), saved.getValue().getExpiresAt());
    }

    @Test
    @DisplayName("It accepts a valid token and cancels the others")
    void testConsume() {
        find(NOW.plusSeconds(1));
        when(tokens.useIfUnused(any(), eq(NOW))).thenReturn(1);

        assertEquals(userId, service.consume("value", PURPOSE));
        verify(tokens).invalidateAll(userId, PURPOSE, NOW);
    }

    @Test
    @DisplayName("It rejects an unknown token")
    void testUnknown() {
        when(tokens.findByTokenHashAndPurpose(anyString(), any())).thenReturn(Optional.empty());

        assertThrows(InvalidTokenException.class, () -> service.consume("value", PURPOSE));
    }

    @Test
    @DisplayName("It rejects a token at its expiry time")
    void testExpired() {
        find(NOW);

        assertThrows(InvalidTokenException.class, () -> service.consume("value", PURPOSE));
        verify(tokens, never()).useIfUnused(any(), any());
    }

    @Test
    @DisplayName("It rejects a token that is already used")
    void testUsed() {
        find(NOW.plusSeconds(1));
        when(tokens.useIfUnused(any(), any())).thenReturn(0);

        assertThrows(InvalidTokenException.class, () -> service.consume("value", PURPOSE));
    }

    private void find(Instant expiresAt) {
        UserToken token = new UserToken(userId, PURPOSE, "hash", expiresAt);
        when(tokens.findByTokenHashAndPurpose(SecretTokens.hash("value"), PURPOSE))
                .thenReturn(Optional.of(token));
    }
}
