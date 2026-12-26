package com.backline.common.security;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Component;

@Component
public class AccessTokenIssuer {

    static final String ISSUER = "backline";
    static final String READ_ONLY_CLAIM = "read_only";

    private final JwtEncoder encoder;
    private final JwtProperties properties;
    private final Clock clock;

    public AccessTokenIssuer(JwtEncoder encoder, JwtProperties properties, Clock clock) {
        this.encoder = encoder;
        this.properties = properties;
        this.clock = clock;
    }

    public String issue(UUID userId) {
        return encode(claims(userId, properties.accessTtl()).build());
    }

    public String issueReadOnly(UUID userId, Duration ttl) {
        return encode(claims(userId, ttl).claim(READ_ONLY_CLAIM, true).build());
    }

    public long accessTtlSeconds() {
        return properties.accessTtl().toSeconds();
    }

    private JwtClaimsSet.Builder claims(UUID userId, Duration ttl) {
        Instant now = Instant.now(clock);
        return JwtClaimsSet.builder()
                .issuer(ISSUER)
                .subject(userId.toString())
                .issuedAt(now)
                .expiresAt(now.plus(ttl));
    }

    private String encode(JwtClaimsSet claims) {
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
