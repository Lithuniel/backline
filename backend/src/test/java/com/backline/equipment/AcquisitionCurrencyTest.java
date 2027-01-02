package com.backline.equipment;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.backline.support.AuthTestSupport.TestUser;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class AcquisitionCurrencyTest extends AbstractApiTest {

    private TestUser alice;

    @BeforeEach
    void logIn() throws Exception {
        alice = AuthTestSupport.alice(mvc);
    }

    @Test
    @DisplayName("It uses euros when the currency is missing")
    void testDefault() throws Exception {
        create("")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.acquisitionCurrency").value("EUR"));
    }

    @Test
    @DisplayName("It stores the currency of the purchase")
    void testCurrency() throws Exception {
        create(",\"acquisitionCurrency\":\"JPY\"")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.acquisitionCurrency").value("JPY"));
    }

    @Test
    @DisplayName("It rejects an unknown currency")
    void testUnknown() throws Exception {
        create(",\"acquisitionCurrency\":\"ESP\"").andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("It changes the currency and keeps it when it is missing")
    void testUpdate() throws Exception {
        String id = JsonPath.read(create("").andReturn().getResponse().getContentAsString(), "$.id");

        update(id, 0, ",\"acquisitionCurrency\":\"USD\"")
                .andExpect(jsonPath("$.acquisitionCurrency").value("USD"));
        update(id, 1, "").andExpect(jsonPath("$.acquisitionCurrency").value("USD"));
    }

    private ResultActions create(String extra) throws Exception {
        return mvc.perform(alice.authorize(post("/api/v1/equipment"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body(extra)));
    }

    private ResultActions update(String id, int version, String extra) throws Exception {
        return mvc.perform(alice.authorize(put("/api/v1/equipment/{id}", id))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body(",\"version\":" + version + extra)))
                .andExpect(status().isOk());
    }

    private static String body(String extra) {
        return "{\"equipmentType\":\"ELECTRIC_GUITAR\",\"brand\":\"Fender\",\"model\":\"Test\",\"acquisitionValue\":100,\"stringDetails\":{}"
                + extra + "}";
    }
}
