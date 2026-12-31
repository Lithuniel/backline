package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.account.service.AccountMailer;
import com.backline.common.web.ClientIp;
import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Transactional(propagation = Propagation.NOT_SUPPORTED)
@ExtendWith(OutputCaptureExtension.class)
@TestPropertySource(
        properties = {
            "backline.attempts.forgot.max=2",
            "backline.attempts.forgot-per-ip.max=3",
            "backline.attempts.reset-per-ip.max=2",
            "backline.attempts.reset-mail.max=1"
        })
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class PasswordResetLimitTest extends AbstractApiTest {

    private static final String IP = "203.0.113.7";
    private static final String OTHER_IP = "203.0.113.8";

    @MockitoBean
    private AccountMailer mailer;

    private final String email = UUID.randomUUID() + "@backline.test";

    @Test
    @DisplayName("It limits the requests for one email, even if it is unknown")
    void testEmailLimit() throws Exception {
        forgot(email, IP).andExpect(status().isAccepted());
        forgot(email, IP).andExpect(status().isAccepted());

        forgot(email, OTHER_IP)
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("TOO_MANY_ATTEMPTS"));
    }

    @Test
    @DisplayName("It limits the requests from one address")
    void testAddressLimit() throws Exception {
        for (int i = 0; i < 3; i++) {
            forgot(i + email, IP).andExpect(status().isAccepted());
        }

        forgot("last-" + email, IP).andExpect(status().isTooManyRequests());
        forgot("last-" + email, OTHER_IP).andExpect(status().isAccepted());
    }

    @Test
    @DisplayName("It limits the links tried from one address")
    void testResetLimit() throws Exception {
        reset(IP).andExpect(status().isBadRequest());
        reset(IP).andExpect(status().isBadRequest());

        reset(IP).andExpect(status().isTooManyRequests());
        reset(OTHER_IP).andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("It stops at the daily limit of emails without telling the user")
    void testDailyMailLimit(CapturedOutput output) throws Exception {
        String second = "second-" + email;
        AuthTestSupport.userWithToken(mvc, email);
        AuthTestSupport.userWithToken(mvc, second);

        forgot(email, IP).andExpect(status().isAccepted());
        verify(mailer, timeout(5000)).sendPasswordReset(eq(email), any());
        forgot(second, IP).andExpect(status().isAccepted());

        verify(mailer, after(500).never()).sendPasswordReset(eq(second), any());
        assertTrue(output.getAll().contains("the daily limit is reached"));
        assertFalse(output.getAll().contains(second));
    }

    private ResultActions forgot(String address, String ip) throws Exception {
        return send("/api/v1/auth/password/forgot", ip, """
                {"email":"%s"}
                """.formatted(address));
    }

    private ResultActions reset(String ip) throws Exception {
        return send("/api/v1/auth/password/reset", ip, """
                {"token":"unknown","newPassword":"correct-horse-battery"}
                """);
    }

    private ResultActions send(String path, String ip, String body) throws Exception {
        return mvc.perform(post(path)
                .header(ClientIp.HEADER, ip)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }
}
