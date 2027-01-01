package com.backline.account;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

class PasswordByteLimitTest extends AbstractApiTest {

    @Test
    @DisplayName("It rejects a password over 72 bytes")
    void testPasswordTooLong() throws Exception {
        String password = "ñ".repeat(40);
        String body = """
                {"token":"unknown","password":"%s","displayName":"Bytes"}
                """.formatted(password);

        mvc.perform(post("/api/v1/auth/register/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    @DisplayName("It accepts a password of exactly 72 bytes")
    void testPasswordAtLimit() throws Exception {
        String password = "ñ".repeat(36);
        String body = """
                {"token":"unknown","password":"%s","displayName":"Limit"}
                """.formatted(password);

        mvc.perform(post("/api/v1/auth/register/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_TOKEN"));
    }
}
