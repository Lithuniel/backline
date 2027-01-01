package com.backline.account.service;

import com.backline.account.service.AttemptLimitProperties.Limit;
import java.time.Clock;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
@EnableConfigurationProperties(AttemptLimitProperties.class)
public class AttemptLimitConfig {

    @Bean
    public AttemptLimiter loginLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.login(), properties, clock);
    }

    @Bean
    public AttemptLimiter registerLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.register(), properties, clock);
    }

    @Bean
    public AttemptLimiter loginIpLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.loginPerIp(), properties, clock);
    }

    @Bean
    public AttemptLimiter registerIpLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.registerPerIp(), properties, clock);
    }

    @Bean
    public AttemptLimiter registerEmailLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.registerEmail(), properties, clock);
    }

    @Bean
    public AttemptLimiter registerMailLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.registerMail(), properties, clock);
    }

    @Bean
    public AttemptLimiter confirmIpLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.confirmPerIp(), properties, clock);
    }

    @Bean
    public AttemptLimiter demoIpLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.demoPerIp(), properties, clock);
    }

    @Bean
    public AttemptLimiter forgotLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.forgot(), properties, clock);
    }

    @Bean
    public AttemptLimiter forgotIpLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.forgotPerIp(), properties, clock);
    }

    @Bean
    public AttemptLimiter resetIpLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.resetPerIp(), properties, clock);
    }

    @Bean
    public AttemptLimiter resetMailLimiter(AttemptLimitProperties properties, Clock clock) {
        return limiter(properties.resetMail(), properties, clock);
    }

    private static AttemptLimiter limiter(Limit limit, AttemptLimitProperties properties, Clock clock) {
        return new AttemptLimiter(limit.max(), limit.window(), properties.maxKeys(), clock);
    }
}
