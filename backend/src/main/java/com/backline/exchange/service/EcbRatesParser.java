package com.backline.exchange.service;

import com.backline.common.money.CurrencyCode;
import com.backline.exchange.domain.ExchangeRate;
import com.backline.exchange.service.exception.ExchangeRateSourceException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import javax.xml.stream.XMLInputFactory;
import javax.xml.stream.XMLStreamConstants;
import javax.xml.stream.XMLStreamException;
import javax.xml.stream.XMLStreamReader;

final class EcbRatesParser {

    private static final Set<String> SUPPORTED =
            Arrays.stream(CurrencyCode.values()).map(Enum::name).collect(Collectors.toUnmodifiableSet());

    private EcbRatesParser() {}

    static List<ExchangeRate> parse(InputStream xml) {
        List<ExchangeRate> rates = new ArrayList<>();
        try {
            XMLStreamReader reader = safeFactory().createXMLStreamReader(xml);
            LocalDate date = null;
            while (reader.hasNext()) {
                if (reader.next() != XMLStreamConstants.START_ELEMENT || !"Cube".equals(reader.getLocalName())) {
                    continue;
                }
                String time = reader.getAttributeValue(null, "time");
                if (time != null) {
                    date = LocalDate.parse(time);
                }
                String currency = reader.getAttributeValue(null, "currency");
                if (currency != null && SUPPORTED.contains(currency)) {
                    rates.add(rate(date, currency, reader.getAttributeValue(null, "rate")));
                }
            }
        } catch (XMLStreamException | RuntimeException ex) {
            throw new ExchangeRateSourceException("The exchange rates could not be read", ex);
        }
        if (rates.isEmpty()) {
            throw new ExchangeRateSourceException("The exchange rates are empty");
        }
        return rates;
    }

    private static ExchangeRate rate(LocalDate date, String currency, String value) {
        BigDecimal unitsPerEur = new BigDecimal(value);
        if (date == null || unitsPerEur.signum() <= 0) {
            throw new IllegalArgumentException("Invalid exchange rate");
        }
        return new ExchangeRate(CurrencyCode.valueOf(currency), date, unitsPerEur);
    }

    private static XMLInputFactory safeFactory() {
        XMLInputFactory factory = XMLInputFactory.newDefaultFactory();
        factory.setProperty(XMLInputFactory.SUPPORT_DTD, false);
        factory.setProperty(XMLInputFactory.IS_SUPPORTING_EXTERNAL_ENTITIES, false);
        return factory;
    }
}
