package com.backline.common.security;

import jakarta.validation.constraints.NotNull;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("backline.jwt")
public record JwtProperties(
        String secret, @NotNull Duration accessTtl, @NotNull Duration refreshTtl) {

    private static final int MIN_SECRET_BYTES = 32;
    private static final String EXAMPLE_PREFIX = "change-me";

    public JwtProperties {
        if (secret == null || secret.isBlank()) {
            throw new IllegalArgumentException("JWT secret is missing (set JWT_SECRET)");
        }
        if (secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalArgumentException("JWT secret must be at least " + MIN_SECRET_BYTES + " bytes");
        }
        if (secret.startsWith(EXAMPLE_PREFIX)) {
            throw new IllegalArgumentException("JWT secret is the public example (set your own JWT_SECRET)");
        }
    }

    @Override
    public String toString() {
        return "JwtProperties[accessTtl=" + accessTtl + ", refreshTtl=" + refreshTtl + "]";
    }
}
