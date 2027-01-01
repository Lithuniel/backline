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
        @NotNull @Valid Limit registerEmail,
        @NotNull @Valid Limit registerMail,
        @NotNull @Valid Limit confirmPerIp,
        @NotNull @Valid Limit demoPerIp,
        @NotNull @Valid Limit forgot,
        @NotNull @Valid Limit forgotPerIp,
        @NotNull @Valid Limit resetPerIp,
        @NotNull @Valid Limit resetMail,
        @Min(1) int maxKeys) {

    public record Limit(@Min(1) int max, @NotNull Duration window) {}
}
