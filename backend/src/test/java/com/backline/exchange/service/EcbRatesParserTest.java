package com.backline.exchange.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.backline.common.money.CurrencyCode;
import com.backline.exchange.domain.ExchangeRate;
import com.backline.exchange.service.exception.ExchangeRateSourceException;
import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class EcbRatesParserTest {

    static final String TWO_DAYS = """
            <?xml version="1.0" encoding="UTF-8"?>
            <gesmes:Envelope xmlns:gesmes="http://www.gesmes.org/xml/2002-08-01"
                             xmlns="http://www.ecb.int/vocabulary/2002-08-01/eurofxref">
              <gesmes:subject>Reference rates</gesmes:subject>
              <Cube>
                <Cube time="2026-12-31">
                  <Cube currency="USD" rate="1.1750"/>
                  <Cube currency="ISK" rate="147.90"/>
                </Cube>
                <Cube time="2026-12-30">
                  <Cube currency="USD" rate="1.1700"/>
                  <Cube currency="JPY" rate="184.09"/>
                </Cube>
              </Cube>
            </gesmes:Envelope>
            """;

    @Test
    @DisplayName("It reads every day and skips other currencies")
    void testParse() {
        List<ExchangeRate> rates = parse(TWO_DAYS);

        assertEquals(3, rates.size());
        assertEquals(CurrencyCode.USD, rates.getFirst().getCurrency());
        assertEquals(LocalDate.of(2026, 12, 31), rates.getFirst().getRateDate());
        assertEquals(new BigDecimal("1.1750"), rates.getFirst().getUnitsPerEur());
        assertEquals(CurrencyCode.JPY, rates.getLast().getCurrency());
        assertEquals(LocalDate.of(2026, 12, 30), rates.getLast().getRateDate());
    }

    @ParameterizedTest
    @DisplayName("It rejects a broken answer")
    @ValueSource(
            strings = {
                "<html>",
                "<Cube/>",
                "<Cube time=\"2026-12-31\"><Cube currency=\"USD\" rate=\"0\"/></Cube>",
                "<Cube time=\"2026-12-31\"><Cube currency=\"USD\" rate=\"N/A\"/></Cube>",
                "<Cube time=\"2026-12-31\"><Cube currency=\"USD\"/></Cube>",
                "<Cube><Cube currency=\"USD\" rate=\"1.1\"/></Cube>"
            })
    void testBroken(String xml) {
        assertThrows(ExchangeRateSourceException.class, () -> parse(xml));
    }

    @Test
    @DisplayName("It never resolves external entities")
    void testExternalEntity() {
        String xml = """
                <!DOCTYPE Cube [<!ENTITY secret SYSTEM "file:///etc/passwd">]>
                <Cube time="2026-12-31">&secret;<Cube currency="USD" rate="1.1"/></Cube>
                """;

        assertThrows(ExchangeRateSourceException.class, () -> parse(xml));
    }

    private static List<ExchangeRate> parse(String xml) {
        return EcbRatesParser.parse(new ByteArrayInputStream(xml.getBytes(StandardCharsets.UTF_8)));
    }
}
