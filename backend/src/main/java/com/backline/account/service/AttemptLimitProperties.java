package com.backline.account.service;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("backline.attempts")
public record AttemptLimitProperties(
        @NotNull @Valid Limit login,
        @NotNull @Valid Limit register,
        @NotNull @Valid Limit loginPerIp,
        @NotNull @Valid Limit registerPerIp,
        @NotNull @Valid Limit demoPerIp,
        @Min(1) int maxKeys) {

    public record Limit(@Min(1) int max, @NotNull Duration window) {}
}
