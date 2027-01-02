package com.backline.exchange.service;

import com.backline.exchange.domain.ExchangeRate;
import com.backline.exchange.repository.ExchangeRateRepository;
import com.backline.exchange.repository.ExchangeRateWriter;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@ConditionalOnBooleanProperty("backline.exchange.enabled")
public class ExchangeRateSync {

    private static final ZoneId ECB_ZONE = ZoneId.of("Europe/Berlin");
    private static final int RECENT_DAYS = 80;

    private final ExchangeRateSource source;
    private final ExchangeRateRepository rates;
    private final ExchangeRateWriter writer;
    private final Clock clock;

    public ExchangeRateSync(
            ExchangeRateSource source, ExchangeRateRepository rates, ExchangeRateWriter writer, Clock clock) {
        this.source = source;
        this.rates = rates;
        this.writer = writer;
        this.clock = clock;
    }

    @Scheduled(initialDelayString = "PT1M", fixedDelayString = "PT6H")
    public void run() {
        try {
            update();
        } catch (RuntimeException ex) {
            log.warn("The exchange rates could not be updated", ex);
        }
    }

    private void update() {
        LocalDate today = LocalDate.now(clock.withZone(ECB_ZONE));
        Optional<LocalDate> latest = rates.findLatestDate();
        if (latest.filter(date -> !date.isBefore(today)).isPresent()) {
            return;
        }
        List<ExchangeRate> missing = latest.map(date -> after(date, today)).orElseGet(source::fetchHistory);
        if (!missing.isEmpty()) {
            writer.insertAll(missing);
            log.info("Stored {} exchange rates", missing.size());
        }
    }

    private List<ExchangeRate> after(LocalDate latest, LocalDate today) {
        List<ExchangeRate> published =
                latest.isAfter(today.minusDays(RECENT_DAYS)) ? source.fetchRecent() : source.fetchHistory();
        return published.stream()
                .filter(rate -> rate.getRateDate().isAfter(latest))
                .toList();
    }
}
