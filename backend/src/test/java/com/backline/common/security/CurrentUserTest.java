package com.backline.common.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.backline.support.AuthTestSupport.TestUser;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class CurrentUserTest extends AbstractApiTest {

    @Test
    @DisplayName("It tells two users apart by their token")
    void testTwoUsers() throws Exception {
        TestUser alice = AuthTestSupport.alice(mvc);
        TestUser bob = AuthTestSupport.bob(mvc);

        assertNotEquals(userIdOf(alice), userIdOf(bob));
    }

    @Test
    @DisplayName("It returns the same id on every request")
    void testStableId() throws Exception {
        TestUser alice = AuthTestSupport.alice(mvc);

        assertEquals(userIdOf(alice), userIdOf(AuthTestSupport.alice(mvc)));
    }

    private String userIdOf(TestUser user) throws Exception {
        String body = mvc.perform(user.authorize(get("/api/v1/probe/me")))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(body, "$.userId");
    }
}
