package com.backline.common.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

class AccessTokenIssuerTest {

    private static final Instant NOW = Instant.parse("2030-01-01T10:00:00Z");
    private static final UUID USER_ID = UUID.fromString("0193a5e0-0000-7000-8000-000000000001");

    private AccessTokenIssuer issuer;
    private NimbusJwtDecoder decoder;

    @BeforeEach
    void setUp() {
        JwtProperties properties = new JwtProperties(
                "unit-test-secret-with-at-least-32-chars", Duration.ofMinutes(15), Duration.ofDays(14));
        JwtConfig config = new JwtConfig(properties);
        issuer = new AccessTokenIssuer(config.jwtEncoder(), properties, Clock.fixed(NOW, ZoneOffset.UTC));
        decoder = (NimbusJwtDecoder) config.jwtDecoder();
        decoder.setJwtValidator(jwt -> OAuth2TokenValidatorResult.success());
    }

    @Test
    @DisplayName("It puts the user id in the subject")
    void testSubject() {
        Jwt jwt = decoder.decode(issuer.issue(USER_ID));

        assertEquals("0193a5e0-0000-7000-8000-000000000001", jwt.getSubject());
    }

    @Test
    @DisplayName("It expires after the access ttl")
    void testExpiry() {
        Jwt jwt = decoder.decode(issuer.issue(USER_ID));

        assertEquals(Instant.parse("2030-01-01T10:15:00Z"), jwt.getExpiresAt());
    }

    @Test
    @DisplayName("It marks only the read-only token as read-only")
    void testReadOnlyClaim() {
        Jwt normal = decoder.decode(issuer.issue(USER_ID));
        Jwt readOnly = decoder.decode(issuer.issueReadOnly(USER_ID, Duration.ofHours(2)));

        assertFalse(normal.hasClaim("read_only"));
        assertTrue(readOnly.getClaimAsBoolean("read_only"));
        assertEquals(Instant.parse("2030-01-01T12:00:00Z"), readOnly.getExpiresAt());
    }

    @Test
    @DisplayName("It signs with HS256")
    void testAlgorithm() {
        Jwt jwt = decoder.decode(issuer.issue(USER_ID));

        assertEquals("HS256", jwt.getHeaders().get("alg").toString());
    }
}
