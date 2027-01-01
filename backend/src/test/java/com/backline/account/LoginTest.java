package com.backline.account;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class LoginTest extends AbstractApiTest {

    @BeforeEach
    void createUser() {
        AuthTestSupport.createUser(context, "login@backline.test");
    }

    @Test
    @DisplayName("It returns an access and a refresh token")
    void testLogin() throws Exception {
        login("""
                {"email":"LOGIN@backline.test","password":"correct-horse-battery"}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.expiresIn").value(900))
                .andExpect(jsonPath("$.refreshToken").isNotEmpty());
    }

    @Test
    @DisplayName("It rejects a wrong password")
    void testWrongPassword() throws Exception {
        login("""
                {"email":"login@backline.test","password":"wrong-password"}
                """)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.detail").value("Invalid email or password"));
    }

    @Test
    @DisplayName("It answers an unknown email like a wrong password")
    void testUnknownEmail() throws Exception {
        login("""
                {"email":"nobody@backline.test","password":"correct-horse-battery"}
                """)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.detail").value("Invalid email or password"));
    }

    @Test
    @DisplayName("It rejects a password over 72 bytes")
    void testPasswordOverLimit() throws Exception {
        String password = "a".repeat(72);
        AuthTestSupport.createUser(context, "long@backline.test", password);

        login("""
                {"email":"long@backline.test","password":"%s"}
                """.formatted(password + "suffix"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    @DisplayName("It rejects a malformed email")
    void testInvalidEmail() throws Exception {
        login("""
                {"email":"eve@backline.test\\nINFO Login ok for admin","password":"correct-horse-battery"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    private ResultActions login(String body) throws Exception {
        return mvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }
}
