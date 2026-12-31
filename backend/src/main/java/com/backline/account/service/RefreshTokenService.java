package com.backline.account.service;

import com.backline.account.domain.RefreshToken;
import com.backline.account.repository.AppUserRepository;
import com.backline.account.repository.RefreshTokenRepository;
import com.backline.account.service.exception.InvalidRefreshTokenException;
import com.backline.common.security.JwtProperties;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class RefreshTokenService {

    private final RefreshTokenRepository tokens;
    private final AppUserRepository users;
    private final JwtProperties properties;
    private final Clock clock;

    public RefreshTokenService(
            RefreshTokenRepository tokens, AppUserRepository users, JwtProperties properties, Clock clock) {
        this.tokens = tokens;
        this.users = users;
        this.properties = properties;
        this.clock = clock;
    }

    @Transactional
    public IssuedRefreshToken issue(UUID userId) {
        return issue(userId, UUID.randomUUID());
    }

    @Transactional(noRollbackFor = InvalidRefreshTokenException.class)
    public IssuedRefreshToken rotate(String value) {
        Instant now = Instant.now(clock);
        RefreshToken current =
                tokens.findByTokenHash(SecretTokens.hash(value)).orElseThrow(InvalidRefreshTokenException::new);
        UUID userId = current.getUserId();
        UUID familyId = current.getFamilyId();
        if (current.isRevoked()) {
            throw reuseDetected(userId, now);
        }
        if (current.isExpired(now)) {
            throw new InvalidRefreshTokenException();
        }
        users.lockById(userId).orElseThrow(InvalidRefreshTokenException::new);
        if (tokens.revokeIfActive(current.getId(), now) == 0) {
            throw reuseDetected(userId, now);
        }
        return issue(userId, familyId);
    }

    @Transactional
    public void revokeFamily(String value) {
        tokens.findByTokenHash(SecretTokens.hash(value))
                .ifPresent(token -> tokens.revokeFamily(token.getFamilyId(), Instant.now(clock)));
    }

    @Transactional
    public void revokeAll(UUID userId) {
        tokens.revokeAllForUser(userId, Instant.now(clock));
    }

    private InvalidRefreshTokenException reuseDetected(UUID userId, Instant now) {
        log.warn("Refresh token reuse detected for user {}", userId);
        tokens.revokeAllForUser(userId, now);
        return new InvalidRefreshTokenException();
    }

    private IssuedRefreshToken issue(UUID userId, UUID familyId) {
        String value = SecretTokens.generate();
        Instant expiresAt = Instant.now(clock).plus(properties.refreshTtl());
        tokens.save(new RefreshToken(userId, familyId, SecretTokens.hash(value), expiresAt));
        return new IssuedRefreshToken(userId, value);
    }
}
