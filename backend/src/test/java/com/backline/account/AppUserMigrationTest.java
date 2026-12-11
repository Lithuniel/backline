package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertThrows;

import com.backline.support.AbstractMySqlIntegrationTest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;

class AppUserMigrationTest extends AbstractMySqlIntegrationTest {

    private static final String INSERT_USER = """
            INSERT INTO app_user (id, email, password_hash, display_name, created_at, updated_at)
            VALUES (UUID_TO_BIN(UUID(), 1), ?, 'hash', 'Test User', UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
            """;

    @Autowired
    private JdbcTemplate jdbc;

    @Test
    @DisplayName("It rejects a duplicate email")
    void testDuplicateEmail() {
        jdbc.update(INSERT_USER, "duplicate@backline.test");

        assertThrows(DuplicateKeyException.class,
                () -> jdbc.update(INSERT_USER, "duplicate@backline.test"));
    }

    @Test
    @DisplayName("It rejects an email that differs only in case")
    void testDuplicateEmailIgnoringCase() {
        jdbc.update(INSERT_USER, "mixed@backline.test");

        assertThrows(DuplicateKeyException.class,
                () -> jdbc.update(INSERT_USER, "MIXED@backline.test"));
    }
}