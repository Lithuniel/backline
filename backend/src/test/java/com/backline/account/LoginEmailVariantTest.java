package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.backline.account.service.AuthService;
import com.backline.account.service.exception.InvalidCredentialsException;
import com.backline.support.AbstractMySqlIntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class LoginEmailVariantTest extends AbstractMySqlIntegrationTest {

    private static final String PASSWORD = "correct-horse-battery";

    @Autowired
    private AuthService service;

    @Test
    @DisplayName("It rejects the email written with other accents")
    void testAccentVariant() {
        String domain = "@" + UUID.randomUUID() + ".test";
        service.register("jose" + domain, PASSWORD, "Jose");

        assertNotNull(service.login("JOSE" + domain, PASSWORD));
        assertThrows(InvalidCredentialsException.class, () -> service.login("josé" + domain, PASSWORD));
    }
}
