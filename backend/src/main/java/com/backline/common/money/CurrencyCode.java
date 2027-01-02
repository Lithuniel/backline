package com.backline.common.money;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Currency;

public enum CurrencyCode {
    USD,
    CAD,
    EUR,
    GBP,
    AUD,
    JPY,
    NZD,
    MXN,
    DKK,
    SEK,
    CHF,
    BRL,
    HKD,
    NOK,
    PHP,
    PLN,
    HUF,
    CZK;

    private final int decimals = Currency.getInstance(name()).getDefaultFractionDigits();

    public BigDecimal round(BigDecimal amount) {
        return amount.setScale(decimals, RoundingMode.HALF_UP);
    }
}
