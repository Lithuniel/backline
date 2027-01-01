package com.backline.account.service;

import com.backline.account.repository.RegistrationTokenRepository;
import java.time.Clock;
import java.time.Instant;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class RegistrationCleanup {

    private final RegistrationTokenRepository tokens;
    private final Clock clock;

    public RegistrationCleanup(RegistrationTokenRepository tokens, Clock clock) {
        this.tokens = tokens;
        this.clock = clock;
    }

    @Transactional
    @Scheduled(initialDelayString = "PT5M", fixedDelayString = "PT1H")
    public void deleteExpired() {
        tokens.deleteExpired(Instant.now(clock));
    }
}
