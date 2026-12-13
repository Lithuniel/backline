package com.backline.account;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PasswordByteLimitTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    @DisplayName("It rejects a password over 72 bytes")
    void testPasswordTooLong() throws Exception {
        String password = "ñ".repeat(40);
        String body = """
                {"email":"bytes@backline.test","password":"%s","displayName":"Bytes"}
                """.formatted(password);

        mockMvc.perform(post("/api/v1/auth/register")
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
                {"email":"limit@backline.test","password":"%s","displayName":"Limit"}
                """.formatted(password);

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated());
    }
}