package com.backline.common.money;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class CurrencyCodeTest {

    @Test
    @DisplayName("It rounds to the cents of the currency")
    void testCents() {
        assertEquals(new BigDecimal("10.13"), CurrencyCode.EUR.round(new BigDecimal("10.125")));
    }

    @Test
    @DisplayName("It rounds yens without decimals")
    void testNoDecimals() {
        assertEquals(new BigDecimal("1235"), CurrencyCode.JPY.round(new BigDecimal("1234.5")));
    }

    @Test
    @DisplayName("It supports eighteen currencies")
    void testCount() {
        assertEquals(18, CurrencyCode.values().length);
    }
}
