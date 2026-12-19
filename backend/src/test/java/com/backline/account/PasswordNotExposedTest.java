package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertFalse;

import com.backline.support.AbstractApiTest;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;

@ExtendWith(OutputCaptureExtension.class)
class PasswordNotExposedTest extends AbstractApiTest {

    @Test
    @DisplayName("It never writes the password to the logs or the responses")
    void testPasswordNotExposed(CapturedOutput output) throws Exception {
        String register = post("/api/v1/auth/register", """
                {"email":"secret@backline.test","password":"S3cret-Pa55word","displayName":"Secret"}
                """);
        String login = post("/api/v1/auth/login", """
                {"email":"secret@backline.test","password":"S3cret-Pa55word"}
                """);
        String failed = post("/api/v1/auth/login", """
                {"email":"secret@backline.test","password":"Wr0ng-Pa55word"}
                """);

        assertFalse(output.getAll().contains("S3cret-Pa55word"));
        assertFalse(output.getAll().contains("Wr0ng-Pa55word"));
        assertFalse(register.contains("S3cret-Pa55word"));
        assertFalse(login.contains("S3cret-Pa55word"));
        assertFalse(failed.contains("Wr0ng-Pa55word"));
    }

    @Test
    @DisplayName("It never writes the tokens to the logs")
    void testTokensNotLogged(CapturedOutput output) throws Exception {
        post("/api/v1/auth/register", """
                {"email":"tokens@backline.test","password":"S3cret-Pa55word","displayName":"Tokens"}
                """);
        String login = post("/api/v1/auth/login", """
                {"email":"tokens@backline.test","password":"S3cret-Pa55word"}
                """);
        String refreshToken = JsonPath.read(login, "$.refreshToken");
        String refreshed = post("/api/v1/auth/refresh", """
                {"refreshToken":"%s"}
                """.formatted(refreshToken));

        assertFalse(output.getAll().contains((String) JsonPath.read(login, "$.accessToken")));
        assertFalse(output.getAll().contains(refreshToken));
        assertFalse(output.getAll().contains((String) JsonPath.read(refreshed, "$.refreshToken")));
    }

    private String post(String path, String json) throws Exception {
        return mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post(path)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andReturn()
                .getResponse()
                .getContentAsString();
    }
}
