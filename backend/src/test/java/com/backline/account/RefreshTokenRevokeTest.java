package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.backline.account.repository.RefreshTokenRepository;
import com.backline.support.AbstractMySqlIntegrationTest;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class RefreshTokenRevokeTest extends AbstractMySqlIntegrationTest {

    private static final String INSERT_USER = """
            INSERT INTO app_user (id, email, password_hash, display_name, created_at, updated_at)
            VALUES (UUID_TO_BIN(?), ?, 'hash', 'Test User', UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
            """;

    private static final String INSERT_TOKEN = """
            INSERT INTO refresh_token (id, user_id, family_id, token_hash, expires_at, created_at)
            VALUES (UUID_TO_BIN(?), UUID_TO_BIN(?), UUID_TO_BIN(UUID()), ?, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
            """;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private RefreshTokenRepository tokens;

    private final UUID tokenId = UUID.randomUUID();

    @BeforeEach
    void insertToken() {
        UUID userId = UUID.randomUUID();
        jdbc.update(INSERT_USER, userId.toString(), "revoke@backline.test");
        jdbc.update(INSERT_TOKEN, tokenId.toString(), userId.toString(), "a".repeat(64));
    }

    @Test
    @DisplayName("It revokes an active token only once")
    void testRevokeOnce() {
        Instant now = Instant.now();

        assertEquals(1, tokens.revokeIfActive(tokenId, now));
        assertEquals(0, tokens.revokeIfActive(tokenId, now));
    }
}
