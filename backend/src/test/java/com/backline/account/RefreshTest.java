package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.backline.support.AuthTestSupport.TestUser;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

@ExtendWith(OutputCaptureExtension.class)
class RefreshTest extends AbstractApiTest {

    @Test
    @DisplayName("It rotates the refresh token")
    void testRotation() throws Exception {
        TestUser user = AuthTestSupport.userWithToken(mvc, "rotate@backline.test");

        String body = refresh(user.refreshToken())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andReturn()
                .getResponse()
                .getContentAsString();

        assertNotEquals(user.refreshToken(), JsonPath.read(body, "$.refreshToken"));
    }

    @Test
    @DisplayName("It revokes every session when a token is reused")
    void testReuseRevokesAll() throws Exception {
        TestUser user = AuthTestSupport.userWithToken(mvc, "reuse@backline.test");
        String body = refresh(user.refreshToken()).andReturn().getResponse().getContentAsString();
        String rotated = JsonPath.read(body, "$.refreshToken");

        refresh(user.refreshToken())
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
        refresh(rotated)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
    }

    @Test
    @DisplayName("It logs a reused token without its value")
    void testReuseLogged(CapturedOutput output) throws Exception {
        TestUser user = AuthTestSupport.userWithToken(mvc, "reuse.log@backline.test");
        refresh(user.refreshToken());

        refresh(user.refreshToken()).andExpect(status().isUnauthorized());

        assertTrue(output.getAll().contains("Refresh token reuse detected for user "));
        assertFalse(output.getAll().contains(user.refreshToken()));
        assertFalse(output.getAll().contains("reuse.log@backline.test"));
    }

    @Test
    @DisplayName("It rejects an unknown refresh token")
    void testUnknownToken() throws Exception {
        refresh("unknown-token")
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_REFRESH_TOKEN"));
    }

    @Test
    @DisplayName("It closes the session on logout")
    void testLogout() throws Exception {
        TestUser user = AuthTestSupport.userWithToken(mvc, "logout@backline.test");

        mvc.perform(post("/api/v1/auth/logout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"" + user.refreshToken() + "\"}"))
                .andExpect(status().isNoContent());

        refresh(user.refreshToken()).andExpect(status().isUnauthorized());
    }

    private ResultActions refresh(String token) throws Exception {
        return mvc.perform(post("/api/v1/auth/refresh")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"refreshToken\":\"" + token + "\"}"));
    }
}
