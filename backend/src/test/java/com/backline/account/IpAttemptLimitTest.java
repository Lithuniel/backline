package com.backline.account;

import static org.hamcrest.Matchers.matchesPattern;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.common.web.ClientIp;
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
@TestPropertySource(
        properties = {
            "backline.attempts.register.max=3",
            "backline.attempts.login-per-ip.max=2",
            "backline.attempts.register-per-ip.max=2",
            "backline.attempts.demo-per-ip.max=2"
        })
@DirtiesContext(classMode = DirtiesContext.ClassMode.BEFORE_EACH_TEST_METHOD)
class IpAttemptLimitTest extends AbstractApiTest {

    private static final String IP = "203.0.113.7";
    private static final String OTHER_IP = "203.0.113.8";

    @Test
    @DisplayName("It blocks an address that tries many accounts")
    void testLoginBlocked() throws Exception {
        login("one@backline.test", IP).andExpect(status().isUnauthorized());
        login("two@backline.test", IP).andExpect(status().isUnauthorized());

        login("three@backline.test", IP)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", matchesPattern("[1-9][0-9]*")))
                .andExpect(jsonPath("$.code").value("TOO_MANY_ATTEMPTS"));
        login("three@backline.test", OTHER_IP).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("It keeps registration open for others when an address is blocked")
    void testRegisterBlocked() throws Exception {
        register("one@backline.test", IP).andExpect(status().isCreated());
        register("two@backline.test", IP).andExpect(status().isCreated());
        register("three@backline.test", IP).andExpect(status().isTooManyRequests());
        register("three@backline.test", IP).andExpect(status().isTooManyRequests());

        register("four@backline.test", OTHER_IP).andExpect(status().isCreated());
    }

    @Test
    @DisplayName("It limits the demo by address")
    void testDemoBlocked() throws Exception {
        demo(IP).andExpect(status().isNotFound());
        demo(IP).andExpect(status().isNotFound());

        demo(IP).andExpect(status().isTooManyRequests());
        demo(OTHER_IP).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("It never logs the address")
    void testAddressNotLogged(CapturedOutput output) throws Exception {
        demo(IP);
        demo(IP);
        demo(IP).andExpect(status().isTooManyRequests());

        assertTrue(output.getAll().contains("Demo blocked by the address limit"));
        assertFalse(output.getAll().contains(IP));
    }

    private ResultActions login(String email, String ip) throws Exception {
        return send("/api/v1/auth/login", ip, """
                {"email":"%s","password":"wrong-password"}
                """.formatted(email));
    }

    private ResultActions register(String email, String ip) throws Exception {
        return send("/api/v1/auth/register", ip, """
                {"email":"%s","password":"correct-horse-battery","displayName":"Limit"}
                """.formatted(email));
    }

    private ResultActions demo(String ip) throws Exception {
        return send("/api/v1/auth/demo", ip, "");
    }

    private ResultActions send(String path, String ip, String body) throws Exception {
        return mvc.perform(post(path)
                .header(ClientIp.HEADER, ip)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }
}
