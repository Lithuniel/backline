package com.backline.account;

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

import com.backline.account.service.AccountMailer;
import com.backline.account.service.DemoAccountService;
import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.backline.support.AuthTestSupport.TestUser;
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

// Emails go out from another thread, which only sees committed data: no test transaction here.
@Transactional(propagation = Propagation.NOT_SUPPORTED)
@ExtendWith(OutputCaptureExtension.class)
class PasswordResetTest extends AbstractApiTest {

    private static final String NEW_PASSWORD = "brand-new-Pa55word";
    private static final int WAIT_MS = 5000;

    @Autowired
    private DemoAccountService demoAccount;

    @MockitoBean
    private AccountMailer mailer;

    private final String email = UUID.randomUUID() + "@backline.test";

    @Test
    @DisplayName("It changes the password with the link of the email")
    void testReset() throws Exception {
        register(email);

        reset(tokenFor(email), NEW_PASSWORD).andExpect(status().isNoContent());

        login(email, AuthTestSupport.PASSWORD).andExpect(status().isUnauthorized());
        login(email, NEW_PASSWORD).andExpect(status().isOk());
        verify(mailer, timeout(WAIT_MS)).sendPasswordChanged(email);
    }

    @Test
    @DisplayName("It accepts each link only once")
    void testUsedLink() throws Exception {
        register(email);
        String token = tokenFor(email);
        reset(token, NEW_PASSWORD).andExpect(status().isNoContent());

        reset(token, "another-Pa55word")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_TOKEN"));
        login(email, NEW_PASSWORD).andExpect(status().isOk());
    }

    @Test
    @DisplayName("It keeps the first link when another one is requested")
    void testSecondRequest() throws Exception {
        register(email);
        String first = tokenFor(email);
        forgot(email).andExpect(status().isAccepted());
        ArgumentCaptor<String> sent = ArgumentCaptor.forClass(String.class);
        verify(mailer, timeout(WAIT_MS).times(2)).sendPasswordReset(eq(email), sent.capture());

        reset(first, NEW_PASSWORD).andExpect(status().isNoContent());
        reset(sent.getAllValues().getLast(), "another-Pa55word").andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("It keeps the link after a password that is not valid")
    void testInvalidPassword() throws Exception {
        register(email);
        String token = tokenFor(email);

        reset(token, "short").andExpect(status().isBadRequest());
        reset(token, NEW_PASSWORD).andExpect(status().isNoContent());
    }

    @Test
    @DisplayName("It closes every session")
    void testSessionsClosed() throws Exception {
        TestUser user = register(email);

        reset(tokenFor(email), NEW_PASSWORD).andExpect(status().isNoContent());

        send("/api/v1/auth/refresh", """
                {"refreshToken":"%s"}
                """.formatted(user.refreshToken())).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("It changes only the password of the owner of the link")
    void testOtherUser() throws Exception {
        String other = "other-" + email;
        register(email);
        register(other);

        reset(tokenFor(email), NEW_PASSWORD).andExpect(status().isNoContent());

        login(other, AuthTestSupport.PASSWORD).andExpect(status().isOk());
        login(other, NEW_PASSWORD).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("It answers the same for an unknown email and sends nothing")
    void testUnknownEmail() throws Exception {
        forgot(email).andExpect(status().isAccepted()).andExpect(content().string(""));

        verify(mailer, after(500).never()).sendPasswordReset(any(), any());
    }

    @Test
    @DisplayName("It never sends a link for the demo account")
    void testDemoAccount() throws Exception {
        demoAccount.ensureAccount();

        forgot("demo@backline.invalid").andExpect(status().isAccepted());

        verify(mailer, after(500).never()).sendPasswordReset(any(), any());
    }

    @Test
    @DisplayName("It lets a blocked user in after the change")
    void testUnlocksLogin() throws Exception {
        register(email);
        for (int i = 0; i < 5; i++) {
            login(email, "wrong-password").andExpect(status().isUnauthorized());
        }
        login(email, AuthTestSupport.PASSWORD).andExpect(status().isTooManyRequests());

        reset(tokenFor(email), NEW_PASSWORD).andExpect(status().isNoContent());

        login(email, NEW_PASSWORD).andExpect(status().isOk());
    }

    @Test
    @DisplayName("It keeps the link and the password out of the logs")
    void testNothingLogged(CapturedOutput output) throws Exception {
        register(email);
        String token = tokenFor(email);
        reset(token, NEW_PASSWORD).andExpect(status().isNoContent());
        reset(token, NEW_PASSWORD).andExpect(status().isBadRequest());

        assertFalse(output.getAll().contains(token));
        assertFalse(output.getAll().contains(NEW_PASSWORD));
        assertFalse(output.getAll().contains(email));
    }

    @Test
    @DisplayName("It rejects an unknown link")
    void testUnknownLink() throws Exception {
        reset("unknown", NEW_PASSWORD)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_TOKEN"));

        verify(mailer, never()).sendPasswordChanged(any());
    }

    private TestUser register(String address) throws Exception {
        return AuthTestSupport.userWithToken(mvc, address);
    }

    private String tokenFor(String address) throws Exception {
        forgot(address).andExpect(status().isAccepted()).andExpect(content().string(""));
        ArgumentCaptor<String> token = ArgumentCaptor.forClass(String.class);
        verify(mailer, timeout(WAIT_MS)).sendPasswordReset(eq(address), token.capture());
        return token.getValue();
    }

    private ResultActions forgot(String address) throws Exception {
        return send("/api/v1/auth/password/forgot", """
                {"email":"%s"}
                """.formatted(address));
    }

    private ResultActions reset(String token, String password) throws Exception {
        return send("/api/v1/auth/password/reset", """
                {"token":"%s","newPassword":"%s"}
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
