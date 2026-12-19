package com.backline.common.security;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import javax.crypto.spec.SecretKeySpec;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.test.web.servlet.ResultActions;

class ProtectedEndpointTest extends AbstractApiTest {

    private static final String PROTECTED = "/api/v1/probe/me";
    private static final Instant FUTURE = Instant.parse("2099-01-01T00:00:00Z");

    @Autowired
    private JwtEncoder encoder;

    @Test
    @DisplayName("It accepts a valid token")
    void testValidToken() throws Exception {
        String token = AuthTestSupport.alice(mvc).accessToken();

        call(token).andExpect(status().isOk());
    }

    @Test
    @DisplayName("It rejects a request without token")
    void testNoToken() throws Exception {
        mvc.perform(get(PROTECTED))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, "Bearer"))
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    @DisplayName("It rejects an expired token")
    void testExpiredToken() throws Exception {
        String token = sign(encoder, AccessTokenIssuer.ISSUER, Instant.parse("2020-01-01T10:15:00Z"));

        call(token)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    @DisplayName("It rejects a token signed with another key")
    void testForeignSignature() throws Exception {
        SecretKeySpec otherKey = new SecretKeySpec(
                "another-secret-with-at-least-32-characters".getBytes(StandardCharsets.UTF_8), "HmacSHA256");
        String token = sign(new NimbusJwtEncoder(new ImmutableSecret<>(otherKey)), AccessTokenIssuer.ISSUER, FUTURE);

        call(token)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    @DisplayName("It rejects a token from another issuer")
    void testForeignIssuer() throws Exception {
        String token = sign(encoder, "another-app", FUTURE);

        call(token)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    @DisplayName("It rejects a token with a modified payload")
    void testModifiedPayload() throws Exception {
        String[] alice = AuthTestSupport.alice(mvc).accessToken().split("\\.");
        String[] bob = AuthTestSupport.bob(mvc).accessToken().split("\\.");
        String forged = alice[0] + "." + bob[1] + "." + alice[2];

        call(forged)
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    private ResultActions call(String token) throws Exception {
        return mvc.perform(get(PROTECTED).header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    private static String sign(JwtEncoder jwtEncoder, String issuer, Instant expiresAt) {
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .subject("0193a5e0-0000-7000-8000-000000000001")
                .issuedAt(expiresAt.minusSeconds(900))
                .expiresAt(expiresAt)
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
