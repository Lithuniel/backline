package com.backline.exchange.repository;

import com.backline.common.money.CurrencyCode;
import com.backline.exchange.domain.ExchangeRate;
import com.backline.exchange.domain.ExchangeRateId;
import java.time.LocalDate;
import java.util.Optional;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

public interface ExchangeRateRepository extends Repository<ExchangeRate, ExchangeRateId> {

    @Query("select max(r.id.rateDate) from ExchangeRate r")
    Optional<LocalDate> findLatestDate();

    Optional<ExchangeRate> findFirstByIdCurrencyAndIdRateDateLessThanEqualOrderByIdRateDateDesc(
            CurrencyCode currency, LocalDate date);

    Optional<ExchangeRate> findFirstByIdCurrencyOrderByIdRateDateAsc(CurrencyCode currency);
}
