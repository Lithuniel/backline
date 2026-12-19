package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.backline.support.AbstractApiTest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;

@ExtendWith(OutputCaptureExtension.class)
class FailedLoginLogTest extends AbstractApiTest {

    @Test
    @DisplayName("It logs a wrong password with a masked email")
    void testWrongPasswordLogged(CapturedOutput output) throws Exception {
        mvc.perform(post("/api/v1/auth/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                {"email":"login.fail@backline.test","password":"S3cret-Pa55word","displayName":"Fail"}
                """));
        login("login.fail@backline.test");

        assertTrue(output.getAll().contains("Failed login attempt for l***@backline.test"));
        assertFalse(output.getAll().contains("login.fail@backline.test"));
    }

    @Test
    @DisplayName("It logs an unknown email the same way")
    void testUnknownEmailLogged(CapturedOutput output) throws Exception {
        login("ghost@backline.test");

        assertTrue(output.getAll().contains("Failed login attempt for g***@backline.test"));
        assertFalse(output.getAll().contains("ghost@backline.test"));
    }

    private void login(String email) throws Exception {
        mvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                {"email":"%s","password":"Wr0ng-Pa55word"}
                """.formatted(email)));
    }
}
