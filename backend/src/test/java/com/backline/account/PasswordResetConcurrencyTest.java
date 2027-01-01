package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.backline.account.domain.TokenPurpose;
import com.backline.account.service.AuthService;
import com.backline.account.service.OneTimeTokenService;
import com.backline.account.service.PasswordResetService;
import com.backline.account.service.exception.InvalidCredentialsException;
import com.backline.account.service.exception.InvalidRefreshTokenException;
import com.backline.account.service.exception.InvalidTokenException;
import com.backline.support.AbstractMySqlIntegrationTest;
import com.backline.support.AuthTestSupport;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationContext;

class PasswordResetConcurrencyTest extends AbstractMySqlIntegrationTest {

    private static final String PASSWORD = "correct-horse-battery";
    private static final String NEW_PASSWORD = "brand-new-Pa55word";
    private static final Duration TTL = Duration.ofHours(1);
    private static final int ROUNDS = 20;

    @Autowired
    private ApplicationContext context;

    @Autowired
    private AuthService auth;

    @Autowired
    private OneTimeTokenService tokens;

    @Autowired
    private PasswordResetService passwordReset;

    @Test
    @DisplayName("It creates links for several users at the same time")
    void testParallelIssue() throws Exception {
        for (int i = 0; i < ROUNDS; i++) {
            UUID first = register(email());
            UUID second = register(email());

            together(() -> issue(first), () -> issue(second));
        }
    }

    @Test
    @DisplayName("It accepts a link once when it is used twice at the same time")
    void testParallelUse() throws Exception {
        String token = issue(register(email()));

        List<Boolean> accepted = together(() -> tryReset(token), () -> tryReset(token));

        assertEquals(1, accepted.stream().filter(Boolean::booleanValue).count());
    }

    @Test
    @DisplayName("It closes the session that is renewed at the same time")
    void testParallelRefresh() throws Exception {
        for (int i = 0; i < ROUNDS; i++) {
            String email = email();
            String token = issue(register(email));
            auth.login(email, PASSWORD);
            String refreshToken = auth.login(email, PASSWORD).refreshToken();

            List<String> results = together(
                    () -> {
                        passwordReset.reset(token, NEW_PASSWORD);
                        return refreshToken;
                    },
                    () -> tryRefresh(refreshToken));

            for (String session : results) {
                assertThrows(InvalidRefreshTokenException.class, () -> auth.refresh(session));
            }
        }
    }

    @Test
    @DisplayName("It closes the session opened with the old password at the same time")
    void testParallelLogin() throws Exception {
        for (int i = 0; i < ROUNDS; i++) {
            String email = email();
            String token = issue(register(email));

            List<String> sessions = together(
                    () -> {
                        passwordReset.reset(token, NEW_PASSWORD);
                        return "";
                    },
                    () -> tryLogin(email));

            for (String session : sessions) {
                assertThrows(InvalidRefreshTokenException.class, () -> auth.refresh(session));
            }
        }
    }

    private String tryLogin(String email) {
        try {
            return auth.login(email, PASSWORD).refreshToken();
        } catch (InvalidCredentialsException ex) {
            return "";
        }
    }

    private String tryRefresh(String refreshToken) {
        try {
            return auth.refresh(refreshToken).refreshToken();
        } catch (InvalidRefreshTokenException ex) {
            return refreshToken;
        }
    }

    private boolean tryReset(String token) {
        try {
            passwordReset.reset(token, NEW_PASSWORD);
            return true;
        } catch (InvalidTokenException ex) {
            return false;
        }
    }

    private UUID register(String email) {
        return AuthTestSupport.createUser(context, email, PASSWORD);
    }

    private String issue(UUID userId) {
        return tokens.issue(userId, TokenPurpose.PASSWORD_RESET, TTL);
    }

    private static String email() {
        return UUID.randomUUID() + "@backline.test";
    }

    private static <T> List<T> together(Callable<T> first, Callable<T> second) throws Exception {
        CyclicBarrier start = new CyclicBarrier(2);
        List<T> results = new ArrayList<>();
        try (ExecutorService threads = Executors.newFixedThreadPool(2)) {
            List<Future<T>> futures = List.of(first, second).stream()
                    .map(task -> threads.submit(() -> {
                        start.await();
                        return task.call();
                    }))
                    .toList();
            for (Future<T> future : futures) {
                results.add(future.get());
            }
        }
        return results;
    }
}
