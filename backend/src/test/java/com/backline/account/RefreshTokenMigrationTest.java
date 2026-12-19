package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.backline.support.AbstractMySqlIntegrationTest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class RefreshTokenMigrationTest extends AbstractMySqlIntegrationTest {

    private static final String INSERT_USER = """
            INSERT INTO app_user (id, email, password_hash, display_name, created_at, updated_at)
            VALUES (UUID_TO_BIN(?), ?, 'hash', 'Test User', UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
            """;

    private static final String INSERT_TOKEN = """
            INSERT INTO refresh_token (id, user_id, family_id, token_hash, expires_at, created_at)
            VALUES (UUID_TO_BIN(UUID()), UUID_TO_BIN(?), UUID_TO_BIN(UUID()), ?, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
            """;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    @DisplayName("It rejects a token of an unknown user")
    void testUnknownUser() {
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbc.update(INSERT_TOKEN, "00000000-0000-7000-8000-000000000000", "hash-unknown-user"));
    }

    @Test
    @DisplayName("It rejects a duplicate token hash")
    void testDuplicateHash() {
        jdbc.update(INSERT_USER, "00000000-0000-7000-8000-000000000001", "token-owner@backline.test");
        jdbc.update(INSERT_TOKEN, "00000000-0000-7000-8000-000000000001", "hash-duplicate");

        assertThrows(
                DuplicateKeyException.class,
                () -> jdbc.update(INSERT_TOKEN, "00000000-0000-7000-8000-000000000001", "hash-duplicate"));
    }

    @Test
    @DisplayName("It deletes the tokens with their user")
    void testCascadeDelete() {
        jdbc.update(INSERT_USER, "00000000-0000-7000-8000-000000000002", "cascade@backline.test");
        jdbc.update(INSERT_TOKEN, "00000000-0000-7000-8000-000000000002", "hash-cascade");

        jdbc.update("DELETE FROM app_user WHERE email = 'cascade@backline.test'");

        assertEquals(
                0,
                jdbc.queryForObject(
                        "SELECT COUNT(*) FROM refresh_token WHERE token_hash = 'hash-cascade'", Integer.class));
    }
}
