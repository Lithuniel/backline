package com.backline.account;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.account.service.DemoAccountService;
import com.backline.account.service.DemoSession;
import com.backline.account.web.dto.DemoSessionResponse;
import com.backline.support.AbstractApiTest;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class DemoSessionTest extends AbstractApiTest {

    @Autowired
    private DemoAccountService demoAccount;

    @Test
    @DisplayName("It hides the demo when it is disabled")
    void testDisabled() throws Exception {
        demoAccount.ensureAccount();

        mvc.perform(post("/api/v1/auth/demo"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("DEMO_NOT_AVAILABLE"));
    }

    @Test
    @DisplayName("It keeps the access token out of toString")
    void testToString() {
        DemoSession session = new DemoSession("secret-token", 60);

        assertFalse(session.toString().contains("secret-token"));
        assertFalse(DemoSessionResponse.from(session).toString().contains("secret-token"));
    }
}
