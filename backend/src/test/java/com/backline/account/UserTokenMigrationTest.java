package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.backline.account.domain.TokenPurpose;
import com.backline.account.domain.UserToken;
import com.backline.account.repository.UserTokenRepository;
import com.backline.support.AbstractMySqlIntegrationTest;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class UserTokenMigrationTest extends AbstractMySqlIntegrationTest {

    private static final String INSERT_USER = """
            INSERT INTO app_user (id, email, password_hash, display_name, created_at, updated_at)
            VALUES (UUID_TO_BIN(?), ?, 'hash', 'Test User', UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
            """;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private UserTokenRepository tokens;

    private final UUID userId = UUID.randomUUID();

    @BeforeEach
    void insertUser() {
        jdbc.update(INSERT_USER, userId.toString(), userId + "@backline.test");
    }

    @Test
    @DisplayName("It rejects a token of an unknown user")
    void testUnknownUser() {
        UserToken token = token(UUID.randomUUID(), "a");

        assertThrows(DataIntegrityViolationException.class, () -> tokens.saveAndFlush(token));
    }

    @Test
    @DisplayName("It rejects a duplicate token hash")
    void testDuplicateHash() {
        tokens.saveAndFlush(token(userId, "b"));
        UserToken duplicate = token(userId, "b");

        assertThrows(DataIntegrityViolationException.class, () -> tokens.saveAndFlush(duplicate));
    }

    @Test
    @DisplayName("It deletes the tokens with their user")
    void testCascadeDelete() {
        tokens.saveAndFlush(token(userId, "c"));

        jdbc.update("DELETE FROM app_user WHERE id = UUID_TO_BIN(?)", userId.toString());

        assertEquals(
                0,
                jdbc.queryForObject(
                        "SELECT COUNT(*) FROM user_token WHERE user_id = UUID_TO_BIN(?)",
                        Integer.class,
                        userId.toString()));
    }

    @Test
    @DisplayName("It uses a token only once")
    void testUseOnce() {
        UUID id = tokens.saveAndFlush(token(userId, "d")).getId();

        assertEquals(1, tokens.useIfUnused(id, Instant.now()));
        assertEquals(0, tokens.useIfUnused(id, Instant.now()));
    }

    private static UserToken token(UUID userId, String letter) {
        return new UserToken(
                userId,
                TokenPurpose.PASSWORD_RESET,
                letter.repeat(64),
                Instant.now().plusSeconds(60));
    }
}
