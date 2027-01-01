package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.account.domain.RegistrationToken;
import com.backline.account.repository.AppUserRepository;
import com.backline.account.repository.RegistrationTokenRepository;
import com.backline.account.service.AccountMailer;
import com.backline.account.service.RegistrationCleanup;
import com.backline.account.web.dto.ConfirmRegistrationRequest;
import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.jayway.jsonpath.JsonPath;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Transactional(propagation = Propagation.NOT_SUPPORTED)
@ExtendWith(OutputCaptureExtension.class)
class RegisterTest extends AbstractApiTest {

    private static final String PASSWORD = "correct-horse-battery";
    private static final int WAIT_MS = 5000;

    @Autowired
    private AppUserRepository users;

    @Autowired
    private RegistrationTokenRepository tokens;

    @Autowired
    private RegistrationCleanup cleanup;

    @MockitoBean
    private AccountMailer mailer;

    private final String email = UUID.randomUUID() + "@backline.test";

    @Test
    @DisplayName("It creates the account with the link and opens a session")
    void testRegister() throws Exception {
        String token = tokenFor(email);

        String body = confirm(token, PASSWORD)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn()
                .getResponse()
                .getContentAsString();

        send("/api/v1/auth/refresh", """
                {"refreshToken":"%s"}
                """.formatted((String) JsonPath.read(body, "$.refreshToken")))
                .andExpect(status().isOk());
        login(email, PASSWORD).andExpect(status().isOk());
        assertEquals("New User", users.findByEmail(email).orElseThrow().getDisplayName());
    }

    @Test
    @DisplayName("It creates no account before the link is used")
    void testNoAccountYet() throws Exception {
        tokenFor(email);

        assertFalse(users.findByEmail(email).isPresent());
        login(email, PASSWORD)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    @DisplayName("It answers the same for a registered email and warns its owner")
    void testRegisteredEmail() throws Exception {
        AuthTestSupport.createUser(context, email);

        register(email.toUpperCase())
                .andExpect(status().isAccepted())
                .andExpect(content().string(""));

        verify(mailer, timeout(WAIT_MS)).sendAlreadyRegistered(email);
        verify(mailer, never()).sendRegistration(any(), any());
    }

    @Test
    @DisplayName("It accepts each link only once")
    void testUsedLink() throws Exception {
        String token = tokenFor(email);
        confirm(token, PASSWORD).andExpect(status().isCreated());

        confirm(token, "another-Pa55word")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_TOKEN"));
        login(email, PASSWORD).andExpect(status().isOk());
    }

    @Test
    @DisplayName("It cancels the other links once the account exists")
    void testOtherLinks() throws Exception {
        String first = tokenFor(email);
        register(email).andExpect(status().isAccepted());
        ArgumentCaptor<String> sent = ArgumentCaptor.forClass(String.class);
        verify(mailer, timeout(WAIT_MS).times(2)).sendRegistration(eq(email), sent.capture());

        confirm(first, PASSWORD).andExpect(status().isCreated());

        confirm(sent.getAllValues().getLast(), "another-Pa55word").andExpect(status().isBadRequest());
        login(email, PASSWORD).andExpect(status().isOk());
    }

    @Test
    @DisplayName("It keeps the link after data that is not valid")
    void testInvalidData() throws Exception {
        String token = tokenFor(email);

        confirm(token, "short")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("password"));
        confirm(token, PASSWORD).andExpect(status().isCreated());
    }

    @Test
    @DisplayName("It rejects an expired link and deletes it")
    void testExpiredLink() throws Exception {
        String token = tokenFor(email);
        RegistrationToken saved = tokens.findAll().stream()
                .filter(found -> found.getEmail().equals(email))
                .findFirst()
                .orElseThrow();
        tokens.delete(saved);
        tokens.save(
                new RegistrationToken(email, saved.getTokenHash(), Instant.now().minus(Duration.ofMinutes(1))));

        confirm(token, PASSWORD)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_TOKEN"));
        cleanup.deleteExpired();
        assertFalse(tokens.findByTokenHash(saved.getTokenHash()).isPresent());
    }

    @Test
    @DisplayName("It keeps the links that have not expired")
    void testCleanupKeepsValid() throws Exception {
        String token = tokenFor(email);

        cleanup.deleteExpired();

        confirm(token, PASSWORD).andExpect(status().isCreated());
    }

    @Test
    @DisplayName("It never lets anyone register the demo email")
    void testDemoEmail() throws Exception {
        register("DEMO@backline.invalid").andExpect(status().isAccepted());

        verify(mailer, after(500).never()).sendRegistration(any(), any());
        verify(mailer, never()).sendAlreadyRegistered(any());
    }

    @Test
    @DisplayName("It rejects an invalid email")
    void testInvalidEmail() throws Exception {
        register("not-an-email")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    @DisplayName("It keeps the link, the password and the email out of the logs")
    void testNothingLogged(CapturedOutput output) throws Exception {
        String token = tokenFor(email);
        confirm(token, PASSWORD).andExpect(status().isCreated());
        confirm(token, PASSWORD).andExpect(status().isBadRequest());

        assertFalse(output.getAll().contains(token));
        assertFalse(output.getAll().contains(PASSWORD));
        assertFalse(output.getAll().contains(email));
        String request = new ConfirmRegistrationRequest(token, PASSWORD, "Ana").toString();
        assertFalse(request.contains(token));
        assertFalse(request.contains(PASSWORD));
    }

    private String tokenFor(String address) throws Exception {
        register(address).andExpect(status().isAccepted()).andExpect(content().string(""));
        ArgumentCaptor<String> token = ArgumentCaptor.forClass(String.class);
        verify(mailer, timeout(WAIT_MS)).sendRegistration(eq(address), token.capture());
        return token.getValue();
    }

    private ResultActions register(String address) throws Exception {
        return send("/api/v1/auth/register", """
                {"email":"%s"}
                """.formatted(address));
    }

    private ResultActions confirm(String token, String password) throws Exception {
        return send("/api/v1/auth/register/confirm", """
                {"token":"%s","password":"%s","displayName":" New User "}
                """.formatted(token, password));
    }

    private ResultActions login(String address, String password) throws Exception {
        return send("/api/v1/auth/login", """
                {"email":"%s","password":"%s"}
                """.formatted(address, password));
    }

    private ResultActions send(String path, String body) throws Exception {
        return mvc.perform(post(path).contentType(MediaType.APPLICATION_JSON).content(body));
    }
}
