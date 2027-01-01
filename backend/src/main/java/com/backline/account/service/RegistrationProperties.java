package com.backline.account.service;

import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.hibernate.validator.constraints.time.DurationMax;
import org.hibernate.validator.constraints.time.DurationMin;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("backline.registration")
public record RegistrationProperties(
        @NotNull @DurationMin(hours = 1) @DurationMax(days = 7)
        Duration tokenTtl) {}
