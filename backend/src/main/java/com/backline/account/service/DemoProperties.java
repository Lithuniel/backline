package com.backline.account.service;

import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.hibernate.validator.constraints.time.DurationMax;
import org.hibernate.validator.constraints.time.DurationMin;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("backline.demo")
public record DemoProperties(
        boolean enabled,

        @NotNull @DurationMin(minutes = 1) @DurationMax(hours = 24)
        Duration sessionTtl) {}
