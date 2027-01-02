package com.backline.common.validation;

import static org.junit.jupiter.api.Assertions.assertEquals;

import jakarta.validation.Configuration;
import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import jakarta.validation.constraints.PastOrPresent;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ValidationClockConfigTest {

    private record Purchase(
            @PastOrPresent LocalDate date, @NotFutureYear Integer year) {}

    @ParameterizedTest(name = "{0}: {1}, {2}")
    @CsvSource({
        "2026-07-01T22:30:00Z, 2026-07-02, 2026, 0",
        "2026-07-01T22:30:00Z, 2026-07-03, 2026, 1",
        "2026-12-31T22:30:00Z, 2027-01-01, 2027, 2",
        "2026-12-31T23:30:00Z, 2027-01-01, 2027, 0"
    })
    @DisplayName("It takes today and the current year from Spanish time")
    void testSpanishTime(Instant now, LocalDate date, Integer year, int violations) {
        Clock clock = Clock.fixed(now, ZoneOffset.UTC);
        Configuration<?> configuration = Validation.byDefaultProvider().configure();
        new ValidationClockConfig().validationClock(clock).customize(configuration);

        try (ValidatorFactory factory = configuration.buildValidatorFactory()) {
            assertEquals(
                    violations,
                    factory.getValidator().validate(new Purchase(date, year)).size());
        }
    }
}
