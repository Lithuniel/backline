package com.backline.account.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import jakarta.mail.Session;
import jakarta.mail.internet.MimeMessage;
import java.time.Duration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSender;

class SmtpAccountMailerTest {

    private static final String EMAIL = "player@backline.test";

    private final MimeMessage message = new MimeMessage((Session) null);
    private final JavaMailSender sender = mock(JavaMailSender.class);
    private SmtpAccountMailer mailer;

    @BeforeEach
    void setUp() {
        when(sender.createMimeMessage()).thenReturn(message);
        PasswordResetProperties properties =
                new PasswordResetProperties(Duration.ofHours(1), "https://backline.example");
        mailer = new SmtpAccountMailer(
                sender,
                properties,
                new RegistrationProperties(Duration.ofHours(24)),
                "Backline <no-reply@backline.example>");
    }

    @Test
    @DisplayName("It sends the token after the hash of the link")
    void testResetLink() throws Exception {
        mailer.sendPasswordReset(EMAIL, "the-token");

        verify(sender).send(message);
        String text = (String) message.getContent();
        assertTrue(text.contains("https://backline.example/reset-password#token=the-token"));
        assertTrue(text.contains("60 minutos"));
        assertEquals(EMAIL, message.getAllRecipients()[0].toString());
        assertEquals("Backline <no-reply@backline.example>", message.getFrom()[0].toString());
    }

    @Test
    @DisplayName("It asks the provider not to track the email")
    void testNoTracking() throws Exception {
        mailer.sendPasswordReset(EMAIL, "the-token");

        assertEquals("0", message.getHeader("X-Mailjet-TrackClick")[0]);
        assertEquals("0", message.getHeader("X-Mailjet-TrackOpen")[0]);
    }

    @Test
    @DisplayName("It warns about a changed password without any token")
    void testPasswordChanged() throws Exception {
        mailer.sendPasswordChanged(EMAIL);

        verify(sender).send(message);
        String text = (String) message.getContent();
        assertTrue(text.contains("https://backline.example/forgot-password"));
        assertFalse(text.contains("token"));
    }

    @Test
    @DisplayName("It sends the registration token after the hash of the link")
    void testRegistrationLink() throws Exception {
        mailer.sendRegistration(EMAIL, "the-token");

        verify(sender).send(message);
        String text = (String) message.getContent();
        assertTrue(text.contains("https://backline.example/confirm-account#token=the-token"));
        assertTrue(text.contains("24 horas"));
        assertEquals("0", message.getHeader("X-Mailjet-TrackClick")[0]);
    }

    @Test
    @DisplayName("It tells the owner that the account already exists, without any token")
    void testAlreadyRegistered() throws Exception {
        mailer.sendAlreadyRegistered(EMAIL);

        verify(sender).send(message);
        String text = (String) message.getContent();
        assertTrue(text.contains("https://backline.example/login"));
        assertTrue(text.contains("https://backline.example/forgot-password"));
        assertFalse(text.contains("token"));
    }
}
