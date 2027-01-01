package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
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
        AuthTestSupport.createUser(context, "login.fail@backline.test", "S3cret-Pa55word");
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
