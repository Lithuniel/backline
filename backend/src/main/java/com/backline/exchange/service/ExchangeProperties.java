package com.backline.exchange.service;

import jakarta.validation.constraints.NotNull;
import java.net.URI;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("backline.exchange")
public record ExchangeProperties(
        @NotNull URI recentUrl,
        @NotNull URI historyUrl,
        @NotNull Duration timeout) {}
