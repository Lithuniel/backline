package com.backline.account.service;

import com.backline.account.domain.RefreshToken;
import com.backline.account.repository.RefreshTokenRepository;
import com.backline.account.service.exception.InvalidRefreshTokenException;
import com.backline.common.security.JwtProperties;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class RefreshTokenService {

    private static final int TOKEN_BYTES = 32;

    private final RefreshTokenRepository tokens;
    private final JwtProperties properties;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public RefreshTokenService(RefreshTokenRepository tokens, JwtProperties properties, Clock clock) {
        this.tokens = tokens;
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
        RefreshToken current = tokens.findByTokenHash(hash(value)).orElseThrow(InvalidRefreshTokenException::new);
        UUID userId = current.getUserId();
        UUID familyId = current.getFamilyId();
        if (current.isRevoked()) {
            throw reuseDetected(userId, now);
        }
        if (current.isExpired(now)) {
            throw new InvalidRefreshTokenException();
        }
        if (tokens.revokeIfActive(current.getId(), now) == 0) {
            throw reuseDetected(userId, now);
        }
        return issue(userId, familyId);
    }

    @Transactional
    public void revokeFamily(String value) {
        tokens.findByTokenHash(hash(value))
                .ifPresent(token -> tokens.revokeFamily(token.getFamilyId(), Instant.now(clock)));
    }

    private InvalidRefreshTokenException reuseDetected(UUID userId, Instant now) {
        log.warn("Refresh token reuse detected for user {}", userId);
        tokens.revokeAllForUser(userId, now);
        return new InvalidRefreshTokenException();
    }

    private IssuedRefreshToken issue(UUID userId, UUID familyId) {
        byte[] bytes = new byte[TOKEN_BYTES];
        random.nextBytes(bytes);
        String value = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        Instant expiresAt = Instant.now(clock).plus(properties.refreshTtl());
        tokens.save(new RefreshToken(userId, familyId, hash(value), expiresAt));
        return new IssuedRefreshToken(userId, value);
    }

    static String hash(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
