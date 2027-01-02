package com.backline.exchange.domain;

import com.backline.common.money.CurrencyCode;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import java.io.Serializable;
import java.time.LocalDate;

@Embeddable
public record ExchangeRateId(
        @Enumerated(EnumType.STRING) @Column(nullable = false, length = 3)
        CurrencyCode currency,

        @Column(nullable = false) LocalDate rateDate)
        implements Serializable {}
