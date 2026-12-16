package com.backline.equipment;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.backline.support.AuthTestSupport.TestUser;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;

class BrandSuggestionTest extends AbstractApiTest {

    private static final String URL = "/api/v1/brands/suggestions";

    @Autowired
    private JdbcTemplate jdbc;

    private TestUser alice;
    private int nextBrandId = 1;

    @BeforeEach
    void setUp() throws Exception {
        alice = AuthTestSupport.alice(mvc);
        knownBrand("Fender");
        knownBrand("Fernandes");
        knownBrand("Gibson");
    }

    @Test
    @DisplayName("It suggests known brands by prefix")
    void testKnownBrands() throws Exception {
        suggest(alice, "fe")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").value(contains("Fender", "Fernandes")));
    }

    @Test
    @DisplayName("It adds the user's own brands")
    void testOwnBrands() throws Exception {
        createWithBrand(alice, "Fenix Custom");

        suggest(alice, "FE")
                .andExpect(jsonPath("$").value(contains("Fender", "Fenix Custom", "Fernandes")));
    }

    @Test
    @DisplayName("It does not repeat a brand written in another case")
    void testNoDuplicates() throws Exception {
        createWithBrand(alice, "fender");

        suggest(alice, "fen")
                .andExpect(jsonPath("$").value(contains("Fender")));
    }

    @Test
    @DisplayName("It leaves out other users' brands")
    void testOtherUsersBrands() throws Exception {
        createWithBrand(AuthTestSupport.bob(mvc), "Ferrington");

        suggest(alice, "fe")
                .andExpect(jsonPath("$").value(not(hasItem("Ferrington"))));
    }

    @Test
    @DisplayName("It matches only the start of the brand")
    void testPrefixOnly() throws Exception {
        suggest(alice, "ender")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    @DisplayName("It treats wildcards as text")
    void testWildcards() throws Exception {
        suggest(alice, "%")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
        suggest(alice, "_")
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    @DisplayName("It returns nothing for a blank text")
    void testBlank() throws Exception {
        suggest(alice, "   ")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    @DisplayName("It returns at most ten brands")
    void testLimit() throws Exception {
        for (int i = 10; i < 22; i++) {
            knownBrand("Brand " + i);
        }

        suggest(alice, "brand")
                .andExpect(jsonPath("$.length()").value(10))
                .andExpect(jsonPath("$[0]").value("Brand 10"));
    }

    @Test
    @DisplayName("It requires the text")
    void testMissingText() throws Exception {
        mvc.perform(alice.authorize(get(URL)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("q"));
    }

    @Test
    @DisplayName("It rejects a text over 100 characters")
    void testTooLong() throws Exception {
        suggest(alice, "a".repeat(101))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("q"));
    }

    @Test
    @DisplayName("It requires authentication")
    void testUnauthenticated() throws Exception {
        mvc.perform(get(URL).param("q", "fe"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    private void knownBrand(String name) {
        jdbc.update("insert into known_brand (id, name) values (?, ?)", nextBrandId++, name);
    }

    private void createWithBrand(TestUser user, String brand) throws Exception {
        mvc.perform(user.authorize(post("/api/v1/equipment"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"equipmentType":"ELECTRIC_GUITAR","brand":"%s","model":"Custom",
                                 "stringDetails":{}}
                                """.formatted(brand)))
                .andExpect(status().isCreated());
    }

    private ResultActions suggest(TestUser user, String text) throws Exception {
        return mvc.perform(user.authorize(get(URL)).param("q", text));
    }
}