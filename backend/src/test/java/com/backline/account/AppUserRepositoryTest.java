package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.account.domain.AppUser;
import com.backline.account.repository.AppUserRepository;
import com.backline.support.AbstractMySqlIntegrationTest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class AppUserRepositoryTest extends AbstractMySqlIntegrationTest {

    @Autowired
    private AppUserRepository users;

    @Test
    @DisplayName("It generates a version 7 id")
    void testVersion7Id() {
        AppUser saved = users.saveAndFlush(new AppUser("v7@backline.test", "hash", "Test User"));

        assertEquals(7, saved.getId().version());
    }

    @Test
    @DisplayName("It fills the audit dates")
    void testAuditDates() {
        AppUser saved = users.saveAndFlush(new AppUser("dates@backline.test", "hash", "Test User"));

        assertNotNull(saved.getCreatedAt());
        assertNotNull(saved.getUpdatedAt());
    }

    @Test
    @DisplayName("It finds a user by email")
    void testFindByEmail() {
        users.saveAndFlush(new AppUser("find@backline.test", "hash", "Test User"));

        assertTrue(users.findByEmail("find@backline.test").isPresent());
    }
}
