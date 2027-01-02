package com.backline.exchange;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.common.money.CurrencyCode;
import com.backline.exchange.domain.ExchangeRate;
import com.backline.exchange.repository.ExchangeRateWriter;
import com.backline.exchange.service.Conversion;
import com.backline.exchange.service.ExchangeService;
import com.backline.support.AbstractMySqlIntegrationTest;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class ExchangeRateMySqlTest extends AbstractMySqlIntegrationTest {

    private static final LocalDate FIRST = LocalDate.of(1999, 1, 4);
    private static final LocalDate FRIDAY = LocalDate.of(2020, 2, 14);
    private static final LocalDate MONDAY = LocalDate.of(2020, 2, 17);

    @Autowired
    private ExchangeRateWriter writer;

    @Autowired
    private ExchangeService service;

    @BeforeEach
    void storeRates() {
        writer.insertAll(List.of(
                rate(CurrencyCode.USD, FIRST, "1.1789"),
                rate(CurrencyCode.USD, FRIDAY, "1.0842"),
                rate(CurrencyCode.USD, MONDAY, "1.0835"),
                rate(CurrencyCode.GBP, FRIDAY, "0.83125")));
    }

    @Test
    @DisplayName("It converts with the rate of the day")
    void testRateOfTheDay() {
        assertConversion("92.23390518", true, convert("100", CurrencyCode.USD, CurrencyCode.EUR, FRIDAY));
        assertConversion("108.42000000", true, convert("100", CurrencyCode.EUR, CurrencyCode.USD, FRIDAY));
    }

    @Test
    @DisplayName("It uses the previous rate on a weekend")
    void testWeekend() {
        assertConversion("108.42000000", true, convert("100", CurrencyCode.EUR, CurrencyCode.USD, FRIDAY.plusDays(1)));
    }

    @Test
    @DisplayName("It crosses two currencies through the euro")
    void testCross() {
        assertConversion("130.43007519", true, convert("100", CurrencyCode.GBP, CurrencyCode.USD, FRIDAY));
    }

    @Test
    @DisplayName("It uses the first rate for an older purchase and tells so")
    void testBeforeTheEuro() {
        assertConversion(
                "117.89000000", false, convert("100", CurrencyCode.EUR, CurrencyCode.USD, LocalDate.of(1990, 5, 1)));
    }

    @Test
    @DisplayName("It uses the latest rate without a date and tells so")
    void testWithoutDate() {
        assertConversion("108.35000000", false, convert("100", CurrencyCode.EUR, CurrencyCode.USD, null));
    }

    @Test
    @DisplayName("It keeps the amount in the same currency")
    void testSameCurrency() {
        assertConversion("100", true, convert("100", CurrencyCode.SEK, CurrencyCode.SEK, null));
    }

    @Test
    @DisplayName("It does not invent a missing rate")
    void testMissingRate() {
        assertTrue(service.convert(BigDecimal.TEN, CurrencyCode.SEK, CurrencyCode.EUR, FRIDAY)
                .isEmpty());
    }

    @Test
    @DisplayName("It tells the latest day")
    void testLatestDate() {
        assertEquals(MONDAY, service.latestDate().orElseThrow());
    }

    @Test
    @DisplayName("It rejects the same day twice")
    void testDuplicate() {
        List<ExchangeRate> repeated = List.of(rate(CurrencyCode.USD, FRIDAY, "2"));

        assertThrows(DuplicateKeyException.class, () -> writer.insertAll(repeated));
    }

    @Test
    @DisplayName("It rejects a rate of zero")
    void testZero() {
        List<ExchangeRate> zero = List.of(rate(CurrencyCode.CHF, FRIDAY, "0"));

        DataAccessException error = assertThrows(DataAccessException.class, () -> writer.insertAll(zero));

        assertTrue(error.getMessage().contains("ck_exchange_rate_units_per_eur"));
    }

    private Conversion convert(String amount, CurrencyCode from, CurrencyCode to, LocalDate date) {
        return service.convert(new BigDecimal(amount), from, to, date).orElseThrow();
    }

    private static void assertConversion(String amount, boolean exactDate, Conversion conversion) {
        assertEquals(new BigDecimal(amount), conversion.amount());
        assertEquals(exactDate, conversion.exactDate());
        assertFalse(conversion.amount().signum() < 0);
    }

    private static ExchangeRate rate(CurrencyCode currency, LocalDate date, String unitsPerEur) {
        return new ExchangeRate(currency, date, new BigDecimal(unitsPerEur));
    }
}
