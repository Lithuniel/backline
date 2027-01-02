package com.backline.exchange.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.backline.common.money.CurrencyCode;
import com.backline.exchange.domain.ExchangeRate;
import com.backline.exchange.repository.ExchangeRateRepository;
import com.backline.exchange.repository.ExchangeRateWriter;
import com.backline.exchange.service.exception.ExchangeRateSourceException;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class ExchangeRateSyncTest {

    private static final LocalDate TODAY = LocalDate.of(2027, 1, 4);

    private final ExchangeRateSource source = mock(ExchangeRateSource.class);
    private final ExchangeRateRepository rates = mock(ExchangeRateRepository.class);
    private final ExchangeRateWriter writer = mock(ExchangeRateWriter.class);
    private final ExchangeRateSync sync = new ExchangeRateSync(
            source, rates, writer, Clock.fixed(Instant.parse("2027-01-04T18:00:00Z"), ZoneOffset.UTC));

    @Test
    @DisplayName("It loads the whole history the first time")
    void testFirstLoad() {
        List<ExchangeRate> history = List.of(usd(LocalDate.of(1999, 1, 4)), usd(TODAY));
        when(rates.findLatestDate()).thenReturn(Optional.empty());
        when(source.fetchHistory()).thenReturn(history);

        sync.run();

        verify(writer).insertAll(history);
    }

    @Test
    @DisplayName("It stores only the days that are missing")
    void testMissingDays() {
        ExchangeRate missing = usd(TODAY);
        when(rates.findLatestDate()).thenReturn(Optional.of(TODAY.minusDays(4)));
        when(source.fetchRecent()).thenReturn(List.of(missing, usd(TODAY.minusDays(4)), usd(TODAY.minusDays(5))));

        sync.run();

        verify(writer).insertAll(List.of(missing));
        verify(source, never()).fetchHistory();
    }

    @Test
    @DisplayName("It uses the history again after a long stop")
    void testLongStop() {
        when(rates.findLatestDate()).thenReturn(Optional.of(TODAY.minusDays(80)));
        when(source.fetchHistory()).thenReturn(List.of(usd(TODAY)));

        sync.run();

        verify(writer).insertAll(any());
        verify(source, never()).fetchRecent();
    }

    @Test
    @DisplayName("It asks for nothing when today is stored")
    void testUpToDate() {
        when(rates.findLatestDate()).thenReturn(Optional.of(TODAY));

        sync.run();

        verifyNoInteractions(source, writer);
    }

    @Test
    @DisplayName("It writes nothing when there are no new days")
    void testNothingNew() {
        when(rates.findLatestDate()).thenReturn(Optional.of(TODAY.minusDays(1)));
        when(source.fetchRecent()).thenReturn(List.of(usd(TODAY.minusDays(1))));

        sync.run();

        verifyNoInteractions(writer);
    }

    @Test
    @DisplayName("It survives a source that is down")
    void testSourceDown() {
        when(rates.findLatestDate()).thenReturn(Optional.empty());
        when(source.fetchHistory()).thenThrow(new ExchangeRateSourceException("down"));

        assertDoesNotThrow(sync::run);
        verifyNoInteractions(writer);
    }

    private static ExchangeRate usd(LocalDate date) {
        return new ExchangeRate(CurrencyCode.USD, date, new BigDecimal("1.1750"));
    }
}
