package com.backline.account.service;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.Duration;
import org.hibernate.validator.constraints.time.DurationMax;
import org.hibernate.validator.constraints.time.DurationMin;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("backline.password-reset")
public record PasswordResetProperties(
        @NotNull @DurationMin(minutes = 5) @DurationMax(hours = 24)
        Duration tokenTtl,

        @NotNull @Pattern(regexp = "https?://[^/\\s]+", message = "must be an address without a final slash")
        String publicUrl) {}
