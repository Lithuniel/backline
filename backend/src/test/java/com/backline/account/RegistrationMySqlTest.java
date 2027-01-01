package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;

import com.backline.account.domain.RegistrationToken;
import com.backline.account.repository.RegistrationTokenRepository;
import com.backline.account.service.AccountMailer;
import com.backline.account.service.RegistrationService;
import com.backline.account.service.exception.InvalidTokenException;
import com.backline.support.AbstractMySqlIntegrationTest;
import com.backline.support.AuthTestSupport;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@TestPropertySource(properties = {"backline.attempts.register.max=1000", "backline.attempts.register-mail.max=1000"})
class RegistrationMySqlTest extends AbstractMySqlIntegrationTest {

    private static final String PASSWORD = "correct-horse-battery";
    private static final int ROUNDS = 20;

    @Autowired
    private ApplicationContext context;

    @Autowired
    private RegistrationService registration;

    @Autowired
    private RegistrationTokenRepository tokens;

    @MockitoBean
    private AccountMailer mailer;

    @Test
    @DisplayName("It rejects a duplicate token hash")
    void testDuplicateHash() {
        Instant expiresAt = Instant.now().plusSeconds(60);
        tokens.saveAndFlush(new RegistrationToken("a@backline.test", "a".repeat(64), expiresAt));
        RegistrationToken duplicate = new RegistrationToken("b@backline.test", "a".repeat(64), expiresAt);

        assertThrows(DataIntegrityViolationException.class, () -> tokens.saveAndFlush(duplicate));
    }

    @Test
    @DisplayName("It sends nothing for an equivalent of a registered email")
    void testAccentVariant() {
        String domain = "@" + UUID.randomUUID() + ".test";
        AuthTestSupport.createUser(context, "jorge" + domain);

        registration.request("jórge" + domain);

        verify(mailer, after(1000).never()).sendRegistration(any(), any());
        verify(mailer, never()).sendAlreadyRegistered(any());
    }

    @Test
    @DisplayName("It creates one account when a link is used twice at the same time")
    void testSameLink() throws Exception {
        for (int i = 0; i < ROUNDS; i++) {
            String token = links(email(), 1).getFirst();

            assertEquals(1, confirmTogether(token, token));
        }
    }

    @Test
    @DisplayName("It creates one account when two links are used at the same time")
    void testTwoLinks() throws Exception {
        for (int i = 0; i < ROUNDS; i++) {
            List<String> links = links(email(), 2);

            assertEquals(1, confirmTogether(links.get(0), links.get(1)));
        }
    }

    private List<String> links(String email, int count) {
        for (int i = 0; i < count; i++) {
            registration.request(email);
        }
        ArgumentCaptor<String> sent = ArgumentCaptor.forClass(String.class);
        verify(mailer, timeout(5000).times(count)).sendRegistration(eq(email), sent.capture());
        return sent.getAllValues();
    }

    private long confirmTogether(String first, String second) throws Exception {
        CyclicBarrier start = new CyclicBarrier(2);
        List<Boolean> results = new ArrayList<>();
        try (ExecutorService threads = Executors.newFixedThreadPool(2)) {
            List<Future<Boolean>> futures = List.of(first, second).stream()
                    .map(token -> threads.submit(() -> {
                        start.await();
                        return tryConfirm(token);
                    }))
                    .toList();
            for (Future<Boolean> future : futures) {
                results.add(future.get());
            }
        }
        return results.stream().filter(Boolean::booleanValue).count();
    }

    private boolean tryConfirm(String token) {
        try {
            registration.confirm(token, PASSWORD, "Test");
            return true;
        } catch (InvalidTokenException ex) {
            return false;
        }
    }

    private static String email() {
        return UUID.randomUUID() + "@backline.test";
    }
}
