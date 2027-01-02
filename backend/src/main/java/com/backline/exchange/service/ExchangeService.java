package com.backline.exchange.service;

import com.backline.common.money.CurrencyCode;
import com.backline.exchange.domain.ExchangeRate;
import com.backline.exchange.repository.ExchangeRateRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class ExchangeService {

    private static final int SCALE = 8;

    private final ExchangeRateRepository rates;
    private final Clock clock;

    public ExchangeService(ExchangeRateRepository rates, Clock clock) {
        this.rates = rates;
        this.clock = clock;
    }

    public Optional<LocalDate> latestDate() {
        return rates.findLatestDate();
    }

    public Optional<Conversion> convert(BigDecimal amount, CurrencyCode from, CurrencyCode to, LocalDate date) {
        if (from == to) {
            return Optional.of(new Conversion(amount, true));
        }
        LocalDate day = date == null ? LocalDate.now(clock) : date;
        return rate(from, day)
                .flatMap(source -> rate(to, day).map(target -> {
                    BigDecimal converted = amount.multiply(target.unitsPerEur())
                            .divide(source.unitsPerEur(), SCALE, RoundingMode.HALF_UP);
                    return new Conversion(converted, date != null && source.exactDate() && target.exactDate());
                }));
    }

    private Optional<DatedRate> rate(CurrencyCode currency, LocalDate day) {
        if (currency == CurrencyCode.EUR) {
            return Optional.of(new DatedRate(BigDecimal.ONE, true));
        }
        return rates.findFirstByIdCurrencyAndIdRateDateLessThanEqualOrderByIdRateDateDesc(currency, day)
                .map(rate -> dated(rate, true))
                .or(() -> rates.findFirstByIdCurrencyOrderByIdRateDateAsc(currency)
                        .map(rate -> dated(rate, false)));
    }

    private static DatedRate dated(ExchangeRate rate, boolean exactDate) {
        return new DatedRate(rate.getUnitsPerEur(), exactDate);
    }

    private record DatedRate(BigDecimal unitsPerEur, boolean exactDate) {}
}
