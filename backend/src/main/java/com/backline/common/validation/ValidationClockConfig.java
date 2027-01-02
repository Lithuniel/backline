package com.backline.common.validation;

import java.time.Clock;
import java.time.ZoneId;
import org.springframework.boot.validation.autoconfigure.ValidationConfigurationCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ValidationClockConfig {

    private static final ZoneId SPAIN = ZoneId.of("Europe/Madrid");

    @Bean
    public ValidationConfigurationCustomizer validationClock(Clock clock) {
        Clock spanishClock = clock.withZone(SPAIN);
        return configuration -> configuration.clockProvider(() -> spanishClock);
    }
}
