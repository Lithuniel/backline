package com.backline.account;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class RegisterTest extends AbstractApiTest {

    @Test
    @DisplayName("It registers a user without exposing the hash")
    void testRegister() throws Exception {
        register("""
                {"email":"New.User@Backline.test","password":"correct-horse-battery","displayName":"New User"}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.email").value("new.user@backline.test"))
                .andExpect(jsonPath("$.displayName").value("New User"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    @DisplayName("It rejects an email already registered")
    void testDuplicateEmail() throws Exception {
        register("""
                {"email":"taken@backline.test","password":"correct-horse-battery","displayName":"First"}
                """);

        register("""
                {"email":"taken@backline.test","password":"correct-horse-battery","displayName":"Second"}
                """)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_REGISTERED"));
    }

    @Test
    @DisplayName("It rejects the same email in another case")
    void testDuplicateEmailIgnoringCase() throws Exception {
        register("""
                {"email":"case@backline.test","password":"correct-horse-battery","displayName":"First"}
                """);

        register("""
                {"email":"CASE@Backline.TEST","password":"correct-horse-battery","displayName":"Second"}
                """)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_REGISTERED"));
    }

    @Test
    @DisplayName("It rejects a password shorter than 8 characters")
    void testShortPassword() throws Exception {
        register("""
                {"email":"short@backline.test","password":"1234567","displayName":"Short"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("password"));
    }

    @Test
    @DisplayName("It rejects an invalid email")
    void testInvalidEmail() throws Exception {
        register("""
                {"email":"not-an-email","password":"correct-horse-battery","displayName":"Invalid"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    private ResultActions register(String body) throws Exception {
        return mvc.perform(post("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }
}
