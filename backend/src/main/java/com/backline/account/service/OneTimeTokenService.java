package com.backline.account.service;

import com.backline.account.domain.TokenPurpose;
import com.backline.account.domain.UserToken;
import com.backline.account.repository.UserTokenRepository;
import com.backline.account.service.exception.InvalidTokenException;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OneTimeTokenService {

    private final UserTokenRepository tokens;
    private final Clock clock;

    public OneTimeTokenService(UserTokenRepository tokens, Clock clock) {
        this.tokens = tokens;
        this.clock = clock;
    }

    // The previous links stay valid: otherwise anyone could cancel them by asking for a new one.
    @Transactional
    public String issue(UUID userId, TokenPurpose purpose, Duration ttl) {
        String value = SecretTokens.generate();
        tokens.save(new UserToken(
                userId, purpose, SecretTokens.hash(value), Instant.now(clock).plus(ttl)));
        return value;
    }

    @Transactional
    public UUID consume(String value, TokenPurpose purpose) {
        Instant now = Instant.now(clock);
        UserToken token = tokens.findByTokenHashAndPurpose(SecretTokens.hash(value), purpose)
                .filter(found -> !found.isExpired(now))
                .orElseThrow(InvalidTokenException::new);
        if (tokens.useIfUnused(token.getId(), now) == 0) {
            throw new InvalidTokenException();
        }
        tokens.invalidateAll(token.getUserId(), purpose, now);
        return token.getUserId();
    }
}
