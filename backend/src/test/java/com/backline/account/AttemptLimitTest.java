package com.backline.account;

import static org.hamcrest.Matchers.matchesPattern;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;

@ExtendWith(OutputCaptureExtension.class)
@TestPropertySource(properties = {"backline.attempts.login.max=3", "backline.attempts.register.max=2"})
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class AttemptLimitTest extends AbstractApiTest {

    private static final String EMAIL = "limit@backline.test";
    private static final String PASSWORD = "correct-horse-battery";

    @Test
    @DisplayName("It blocks the login after too many failures")
    void testLoginBlocked() throws Exception {
        register(EMAIL).andExpect(status().isCreated());
        failLogin(EMAIL, 3);

        login(EMAIL, PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", matchesPattern("[1-9][0-9]*")))
                .andExpect(jsonPath("$.code").value("TOO_MANY_ATTEMPTS"));
    }

    @Test
    @DisplayName("It blocks an unknown email the same way")
    void testUnknownEmailBlocked() throws Exception {
        failLogin("ghost@backline.test", 3);

        login("GHOST@backline.test", PASSWORD)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("TOO_MANY_ATTEMPTS"));
    }

    @Test
    @DisplayName("It forgets the failures after a good login")
    void testLoginResets() throws Exception {
        register(EMAIL).andExpect(status().isCreated());
        failLogin(EMAIL, 2);
        login(EMAIL, PASSWORD).andExpect(status().isOk());

        failLogin(EMAIL, 2);
        login(EMAIL, PASSWORD).andExpect(status().isOk());
    }

    @Test
    @DisplayName("It blocks the registration over the limit")
    void testRegisterBlocked() throws Exception {
        register("one@backline.test").andExpect(status().isCreated());
        register("two@backline.test").andExpect(status().isCreated());

        register("three@backline.test")
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("TOO_MANY_ATTEMPTS"));
    }

    @Test
    @DisplayName("It logs a blocked login with a masked email")
    void testBlockedLogged(CapturedOutput output) throws Exception {
        failLogin(EMAIL, 3);
        login(EMAIL, PASSWORD).andExpect(status().isTooManyRequests());

        assertTrue(output.getAll().contains("Login blocked for l***@backline.test"));
        assertFalse(output.getAll().contains(EMAIL));
    }

    private void failLogin(String email, int times) throws Exception {
        for (int i = 0; i < times; i++) {
            login(email, "wrong-password").andExpect(status().isUnauthorized());
        }
    }

    private ResultActions login(String email, String password) throws Exception {
        return send("/api/v1/auth/login", """
                {"email":"%s","password":"%s"}
                """.formatted(email, password));
    }

    private ResultActions register(String email) throws Exception {
        return send("/api/v1/auth/register", """
                {"email":"%s","password":"%s","displayName":"Limit"}
                """.formatted(email, PASSWORD));
    }

    private ResultActions send(String path, String body) throws Exception {
        return mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body));
    }
}
