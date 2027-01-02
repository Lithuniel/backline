package com.backline.exchange.domain;

import com.backline.common.money.CurrencyCode;
import jakarta.persistence.Column;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.LocalDate;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.Immutable;

@Entity
@Immutable
@Table(name = "exchange_rate")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ExchangeRate {

    @EmbeddedId
    private ExchangeRateId id;

    @Column(nullable = false, precision = 28, scale = 8)
    private BigDecimal unitsPerEur;

    public ExchangeRate(CurrencyCode currency, LocalDate rateDate, BigDecimal unitsPerEur) {
        this.id = new ExchangeRateId(currency, rateDate);
        this.unitsPerEur = unitsPerEur;
    }

    public CurrencyCode getCurrency() {
        return id.currency();
    }

    public LocalDate getRateDate() {
        return id.rateDate();
    }
}
