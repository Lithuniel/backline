package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTimeout;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import java.io.IOException;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

// The mail server accepts the connection and never answers, the worst kind of outage.
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@ExtendWith(OutputCaptureExtension.class)
class MailOutageTest extends AbstractApiTest {

    private static final Duration MAIL_TIMEOUT = Duration.ofSeconds(4);
    private static final ServerSocket SILENT_SERVER = openServer();

    @DynamicPropertySource
    static void mailProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.mail.host", () -> "127.0.0.1");
        registry.add("spring.mail.port", SILENT_SERVER::getLocalPort);
        registry.add("spring.mail.properties.mail.smtp.timeout", MAIL_TIMEOUT::toMillis);
        registry.add("backline.mail.from", () -> "no-reply@backline.test");
    }

    @AfterAll
    static void closeServer() throws IOException {
        SILENT_SERVER.close();
    }

    @Test
    @DisplayName("It stays healthy without the mail server")
    void testHealth() throws Exception {
        mvc.perform(get("/actuator/health")).andExpect(status().isOk());
    }

    @Test
    @DisplayName("It keeps working while the mail server does not answer")
    void testSilentServer(CapturedOutput output) throws Exception {
        String email = UUID.randomUUID() + "@backline.test";
        AuthTestSupport.userWithToken(mvc, email);

        assertTimeout(MAIL_TIMEOUT.dividedBy(2), () -> send("/api/v1/auth/password/forgot", """
                {"email":"%s"}
                """.formatted(email), 202));
        send("/api/v1/auth/login", """
                {"email":"%s","password":"%s"}
                """.formatted(email, AuthTestSupport.PASSWORD), 200);

        waitForLog(output, "Email not sent");
        assertFalse(output.getAll().contains(email));
    }

    private void send(String path, String body, int expected) throws Exception {
        mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().is(expected));
    }

    private static void waitForLog(CapturedOutput output, String text) throws InterruptedException {
        Instant limit = Instant.now().plus(MAIL_TIMEOUT.multipliedBy(5));
        while (!output.getAll().contains(text) && Instant.now().isBefore(limit)) {
            Thread.sleep(50);
        }
        assertTrue(output.getAll().contains(text));
    }

    private static ServerSocket openServer() {
        try {
            return new ServerSocket(0, 50, InetAddress.getLoopbackAddress());
        } catch (IOException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
