package com.backline.account;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.common.web.ClientIp;
import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Transactional(propagation = Propagation.NOT_SUPPORTED)
@TestPropertySource(
        properties = {
            "backline.attempts.register-email.max=1",
            "backline.attempts.register-mail.max=2",
            "backline.attempts.confirm-per-ip.max=2"
        })
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class RegistrationLimitTest extends AbstractApiTest {

    private static final String IP = "203.0.113.7";
    private static final String OTHER_IP = "203.0.113.8";

    @Test
    @DisplayName("It limits the emails for one address, with or without an account")
    void testEmailLimit() throws Exception {
        AuthTestSupport.createUser(context, "known@backline.test");

        register("known@backline.test").andExpect(status().isAccepted());
        register("unknown@backline.test").andExpect(status().isAccepted());

        register("KNOWN@backline.test").andExpect(status().isTooManyRequests());
        register("UNKNOWN@backline.test").andExpect(status().isTooManyRequests());
    }

    @Test
    @DisplayName("It stops at the daily limit of emails and keeps the password reset open")
    void testDailyMailLimit() throws Exception {
        register("one@backline.test").andExpect(status().isAccepted());
        register("two@backline.test").andExpect(status().isAccepted());

        register("three@backline.test")
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("TOO_MANY_ATTEMPTS"));
        send("/api/v1/auth/password/forgot", IP, """
                {"email":"one@backline.test"}
                """).andExpect(status().isAccepted());
    }

    @Test
    @DisplayName("It limits the links tried from one address")
    void testConfirmLimit() throws Exception {
        confirm(IP).andExpect(status().isBadRequest());
        confirm(IP).andExpect(status().isBadRequest());

        confirm(IP).andExpect(status().isTooManyRequests());
        confirm(OTHER_IP).andExpect(status().isBadRequest());
    }

    private ResultActions register(String email) throws Exception {
        return send("/api/v1/auth/register", IP, """
                {"email":"%s"}
                """.formatted(email));
    }

    private ResultActions confirm(String ip) throws Exception {
        return send("/api/v1/auth/register/confirm", ip, """
                {"token":"unknown","password":"correct-horse-battery","displayName":"Limit"}
                """);
    }

    private ResultActions send(String path, String ip, String body) throws Exception {
        return mvc.perform(post(path)
                .header(ClientIp.HEADER, ip)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }
}
