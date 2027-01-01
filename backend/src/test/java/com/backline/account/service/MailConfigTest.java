package com.backline.account.service;

import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;

import java.time.Duration;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSender;

class MailConfigTest {

    private final MailConfig config = new MailConfig();
    private final JavaMailSender sender = mock(JavaMailSender.class);
    private final PasswordResetProperties properties =
            new PasswordResetProperties(Duration.ofHours(1), "https://backline.example");
    private final RegistrationProperties registration = new RegistrationProperties(Duration.ofHours(24));

    @Test
    @DisplayName("It turns the email off without a mail server")
    void testDisabled() {
        assertInstanceOf(DisabledAccountMailer.class, config.accountMailer(sender, properties, registration, "", ""));
    }

    @Test
    @DisplayName("It sends by SMTP with a mail server")
    void testEnabled() {
        assertInstanceOf(
                SmtpAccountMailer.class,
                config.accountMailer(sender, properties, registration, "mail.test", "no-reply@mail.test"));
    }

    @Test
    @DisplayName("It does not start without a sender address")
    void testMissingFrom() {
        assertThrows(
                IllegalStateException.class,
                () -> config.accountMailer(sender, properties, registration, "mail.test", ""));
    }
}
