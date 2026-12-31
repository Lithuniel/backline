package com.backline.account.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.net.ConnectException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.mail.MailSendException;

@ExtendWith(OutputCaptureExtension.class)
class BackgroundMailTest {

    @Test
    @DisplayName("It survives a failed email without logging the address")
    void testFailure(CapturedOutput output) {
        BackgroundMail background = new BackgroundMail(Runnable::run);

        assertDoesNotThrow(() -> background.run(() -> {
            throw new MailSendException(
                    "550 player@backline.test rejected", new ConnectException("player@backline.test"));
        }));

        assertTrue(output.getAll().contains("Email not sent: MailSendException < ConnectException"));
        assertFalse(output.getAll().contains("player@backline.test"));
    }

    @Test
    @DisplayName("It drops the email when the queue is full")
    void testQueueFull(CapturedOutput output) {
        BackgroundMail background = new BackgroundMail(task -> {
            throw new TaskRejectedException("full");
        });

        assertDoesNotThrow(() -> background.run(() -> {}));

        assertTrue(output.getAll().contains("Email dropped: the queue is full"));
    }
}
