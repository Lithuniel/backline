package com.backline.dashboard;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.common.money.CurrencyCode;
import com.backline.exchange.domain.ExchangeRate;
import com.backline.exchange.repository.ExchangeRateWriter;
import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.backline.support.AuthTestSupport.TestUser;
import com.jayway.jsonpath.JsonPath;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class DashboardApiTest extends AbstractApiTest {

    @Autowired
    private ExchangeRateWriter rates;

    private TestUser alice;

    @BeforeEach
    void logIn() throws Exception {
        alice = AuthTestSupport.alice(mvc);
    }

    @Test
    @DisplayName("It requires a session")
    void testUnauthenticated() throws Exception {
        mvc.perform(get("/api/v1/dashboard")).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("It answers zeros for an empty collection")
    void testEmpty() throws Exception {
        dashboard(alice, "EUR")
                .andExpect(jsonPath("$.currency").value("EUR"))
                .andExpect(jsonPath("$.totalPaid").value("0.00"))
                .andExpect(jsonPath("$.instrumentCount").value(0))
                .andExpect(jsonPath("$.byType", hasSize(0)))
                .andExpect(jsonPath("$.byYear", hasSize(0)))
                .andExpect(jsonPath("$.withoutDate").isEmpty());
    }

    @Test
    @DisplayName("It adds what was paid by type and by year")
    void testTotals() throws Exception {
        add(alice, "ELECTRIC_GUITAR", "1000.10", "EUR", "2020-02-14");
        add(alice, "ELECTRIC_GUITAR", "2000.20", "EUR", "2021-05-01");
        add(alice, "BASS_GUITAR", "5000", "EUR", "2020-12-31");
        add(alice, "ACOUSTIC_GUITAR", "0", "EUR", null);
        add(alice, "CLASSICAL_GUITAR", null, null, "2022-01-01");

        dashboard(alice, "EUR")
                .andExpect(jsonPath("$.totalPaid").value("8000.30"))
                .andExpect(jsonPath("$.instrumentCount").value(5))
                .andExpect(jsonPath("$.withoutPriceCount").value(1))
                .andExpect(jsonPath("$.approximateRateCount").value(0))
                .andExpect(jsonPath("$.converted").value(false))
                .andExpect(jsonPath("$.latestRateDate").isEmpty())
                .andExpect(jsonPath("$.byType", hasSize(3)))
                .andExpect(jsonPath("$.byType[0].equipmentType").value("BASS_GUITAR"))
                .andExpect(jsonPath("$.byType[0].paid").value("5000.00"))
                .andExpect(jsonPath("$.byType[1].count").value(2))
                .andExpect(jsonPath("$.byType[1].paid").value("3000.30"))
                .andExpect(jsonPath("$.byYear", hasSize(2)))
                .andExpect(jsonPath("$.byYear[0].year").value(2020))
                .andExpect(jsonPath("$.byYear[0].paid").value("6000.10"))
                .andExpect(jsonPath("$.byYear[1].year").value(2021))
                .andExpect(jsonPath("$.withoutDate.count").value(1))
                .andExpect(jsonPath("$.withoutDate.paid").value("0.00"));
    }

    @Test
    @DisplayName("It converts every purchase with the rate of its day")
    void testConversion() throws Exception {
        rates.insertAll(List.of(
                new ExchangeRate(CurrencyCode.USD, LocalDate.of(2020, 2, 14), new BigDecimal("1.0842")),
                new ExchangeRate(CurrencyCode.USD, LocalDate.of(2026, 12, 31), new BigDecimal("1.1750"))));
        add(alice, "ELECTRIC_GUITAR", "100", "EUR", "2020-02-15");
        add(alice, "ELECTRIC_GUITAR", "100", "EUR", "2027-01-01");
        add(alice, "BASS_GUITAR", "50", "USD", null);
        add(alice, "BASS_GUITAR", "100", "EUR", null);

        dashboard(alice, "USD")
                .andExpect(jsonPath("$.currency").value("USD"))
                .andExpect(jsonPath("$.totalPaid").value("393.42"))
                .andExpect(jsonPath("$.converted").value(true))
                .andExpect(jsonPath("$.latestRateDate").value("2026-12-31"))
                .andExpect(jsonPath("$.approximateRateCount").value(1));
    }

    @Test
    @DisplayName("It rounds the total and not every purchase")
    void testRounding() throws Exception {
        LocalDate day = LocalDate.of(2020, 2, 14);
        rates.insertAll(List.of(new ExchangeRate(CurrencyCode.USD, day, new BigDecimal("1.0842"))));
        for (int index = 0; index < 3; index++) {
            add(alice, "ELECTRIC_GUITAR", "10", "EUR", day.toString());
        }

        dashboard(alice, "USD")
                .andExpect(jsonPath("$.totalPaid").value("32.53"))
                .andExpect(jsonPath("$.byType[0].paid").value("32.53"));
    }

    @Test
    @DisplayName("It leaves out and counts what it cannot convert")
    void testMissingRate() throws Exception {
        add(alice, "ELECTRIC_GUITAR", "100", "SEK", "2020-02-15");
        add(alice, "ELECTRIC_GUITAR", "100", "EUR", "2020-02-15");

        dashboard(alice, "EUR")
                .andExpect(jsonPath("$.totalPaid").value("100.00"))
                .andExpect(jsonPath("$.notConvertedCount").value(1))
                .andExpect(jsonPath("$.instrumentCount").value(2));
    }

    @Test
    @DisplayName("It leaves out what is no longer owned")
    void testNotOwned() throws Exception {
        String id = add(alice, "ELECTRIC_GUITAR", "100", "EUR", "2020-02-15");
        mvc.perform(alice.authorize(patch("/api/v1/equipment/{id}/status", id))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"STOLEN\",\"version\":0}"))
                .andExpect(status().isOk());

        dashboard(alice, "EUR")
                .andExpect(jsonPath("$.instrumentCount").value(0))
                .andExpect(jsonPath("$.totalPaid").value("0.00"));
    }

    @Test
    @DisplayName("It never counts the equipment of another user")
    void testIsolation() throws Exception {
        add(AuthTestSupport.bob(mvc), "ELECTRIC_GUITAR", "9999", "EUR", "2020-02-15");

        dashboard(alice, "EUR")
                .andExpect(jsonPath("$.instrumentCount").value(0))
                .andExpect(jsonPath("$.totalPaid").value("0.00"));
    }

    @Test
    @DisplayName("It rejects an unknown currency")
    void testUnknownCurrency() throws Exception {
        mvc.perform(alice.authorize(get("/api/v1/dashboard").param("currency", "ESP")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    private ResultActions dashboard(TestUser user, String currency) throws Exception {
        return mvc.perform(user.authorize(get("/api/v1/dashboard").param("currency", currency)))
                .andExpect(status().isOk());
    }

    private String add(TestUser user, String type, String value, String currency, String date) throws Exception {
        String body = """
                {"equipmentType":"%s","brand":"Fender","model":"Test","acquisitionValue":%s,
                 "acquisitionCurrency":%s,"acquisitionDate":%s,"stringDetails":{}}
                """.formatted(type, value, quoted(currency), quoted(date));
        String created = mvc.perform(user.authorize(post("/api/v1/equipment"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(created, "$.id");
    }

    private static String quoted(String value) {
        return value == null ? null : "\"" + value + "\"";
    }
}
