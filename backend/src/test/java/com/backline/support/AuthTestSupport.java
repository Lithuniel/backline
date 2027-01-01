package com.backline.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.backline.account.domain.AppUser;
import com.backline.account.repository.AppUserRepository;
import com.jayway.jsonpath.JsonPath;
import java.util.UUID;
import org.springframework.context.ApplicationContext;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

public final class AuthTestSupport {

    public static final String PASSWORD = "correct-horse-battery";
    public static final String ALICE = "alice@backline.test";
    public static final String BOB = "bob@backline.test";

    public record TestUser(String email, String accessToken, String refreshToken) {

        public MockHttpServletRequestBuilder authorize(MockHttpServletRequestBuilder request) {
            return request.header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken);
        }
    }

    private AuthTestSupport() {}

    public static TestUser alice(MockMvc mvc) throws Exception {
        return userWithToken(mvc, ALICE);
    }

    public static TestUser bob(MockMvc mvc) throws Exception {
        return userWithToken(mvc, BOB);
    }

    public static TestUser userWithToken(MockMvc mvc, String email) throws Exception {
        createUser(mvc.getDispatcherServlet().getWebApplicationContext(), email);
        String body = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, PASSWORD)))
                .andReturn()
                .getResponse()
                .getContentAsString();
        return new TestUser(email, JsonPath.read(body, "$.accessToken"), JsonPath.read(body, "$.refreshToken"));
    }

    public static UUID createUser(ApplicationContext context, String email) {
        return createUser(context, email, PASSWORD);
    }

    public static UUID createUser(ApplicationContext context, String email, String password) {
        AppUserRepository users = context.getBean(AppUserRepository.class);
        PasswordEncoder encoder = context.getBean(PasswordEncoder.class);
        return users.findByEmail(email)
                .orElseGet(() -> users.saveAndFlush(new AppUser(email, encoder.encode(password), "Test User")))
                .getId();
    }
}
