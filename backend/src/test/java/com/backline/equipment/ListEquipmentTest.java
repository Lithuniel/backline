package com.backline.equipment;

import static org.hamcrest.Matchers.contains;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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

class ListEquipmentTest extends AbstractApiTest {

    private static final String URL = "/api/v1/equipment";

    private TestUser alice;

    @BeforeEach
    void setUp() throws Exception {
        alice = AuthTestSupport.alice(mvc);
    }

    @Test
    @DisplayName("It lists the newest equipment first")
    void testDefaultOrder() throws Exception {
        create(alice, "ELECTRIC_GUITAR", "Fender", "Stratocaster");
        create(alice, "BASS_GUITAR", "Ibanez", "SR500");
        create(alice, "ACOUSTIC_GUITAR", "Martin", "D-28");

        list(alice, "")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].brand").value(contains("Martin", "Ibanez", "Fender")))
                .andExpect(jsonPath("$.content[0].equipmentType").value("ACOUSTIC_GUITAR"))
                .andExpect(jsonPath("$.content[0].ownershipStatus").value("OWNED"))
                .andExpect(jsonPath("$.content[0].createdAt").isNotEmpty())
                .andExpect(jsonPath("$.content[0].userId").doesNotExist())
                .andExpect(jsonPath("$.content[0].serialNumber").doesNotExist())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.totalElements").value(3));
    }

    @Test
    @DisplayName("It filters by type")
    void testFilterByType() throws Exception {
        create(alice, "ELECTRIC_GUITAR", "Fender", "Stratocaster");
        create(alice, "BASS_GUITAR", "Fender", "Precision");

        list(alice, "?type=BASS_GUITAR")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].model").value(contains("Precision")))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    @DisplayName("It filters by ownership status")
    void testFilterByStatus() throws Exception {
        create(alice, "ELECTRIC_GUITAR", "Fender", "Stratocaster");
        String stolen = create(alice, "ELECTRIC_GUITAR", "Gibson", "Les Paul");
        mvc.perform(alice.authorize(patch(URL + "/" + stolen + "/status"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"STOLEN","version":0}
                                """))
                .andExpect(status().isOk());

        list(alice, "?status=STOLEN")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].brand").value(contains("Gibson")))
                .andExpect(jsonPath("$.content[0].ownershipStatus").value("STOLEN"));
    }

    @Test
    @DisplayName("It searches brand and model ignoring case")
    void testSearch() throws Exception {
        create(alice, "ELECTRIC_GUITAR", "Fender", "Stratocaster");
        create(alice, "ELECTRIC_GUITAR", "Gibson", "Les Paul");
        create(alice, "BASS_GUITAR", "Ibanez", "SR500");

        list(alice, "?q=STRAT")
                .andExpect(jsonPath("$.content[*].brand").value(contains("Fender")));
        list(alice, "?q=gib")
                .andExpect(jsonPath("$.content[*].model").value(contains("Les Paul")));
    }

    @Test
    @DisplayName("It treats wildcards in the search as text")
    void testSearchWildcards() throws Exception {
        create(alice, "ELECTRIC_GUITAR", "Fender", "Stratocaster");

        list(alice, "?q=%25")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
        list(alice, "?q=_")
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    @DisplayName("It sorts by an allowed field")
    void testSortByBrand() throws Exception {
        create(alice, "ELECTRIC_GUITAR", "Ibanez", "RG550");
        create(alice, "ELECTRIC_GUITAR", "Fender", "Stratocaster");
        create(alice, "ELECTRIC_GUITAR", "Gibson", "Les Paul");

        list(alice, "?sort=brand,asc")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].brand").value(contains("Fender", "Gibson", "Ibanez")));
    }

    @Test
    @DisplayName("It paginates the results")
    void testPagination() throws Exception {
        create(alice, "ELECTRIC_GUITAR", "Fender", "Stratocaster");
        create(alice, "ELECTRIC_GUITAR", "Gibson", "Les Paul");
        create(alice, "ELECTRIC_GUITAR", "Ibanez", "RG550");

        list(alice, "?page=1&size=2")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].brand").value(contains("Fender")))
                .andExpect(jsonPath("$.page").value(1))
                .andExpect(jsonPath("$.size").value(2))
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(2));
    }

    @Test
    @DisplayName("It rejects a page size over 100")
    void testSizeTooLarge() throws Exception {
        list(alice, "?size=101")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("size"));
    }

        @Test
    @DisplayName("It rejects a negative page")
    void testNegativePage() throws Exception {
        list(alice, "?page=-1")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("page"));
    }

    @Test
    @DisplayName("It rejects a page beyond the limit")
    void testPageTooFar() throws Exception {
        list(alice, "?page=10001")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("page"));
    }

    @Test
    @DisplayName("It rejects a search text over 100 characters")
    void testSearchTooLong() throws Exception {
        list(alice, "?q=" + "a".repeat(101))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("q"));
    }

    @Test
    @DisplayName("It rejects sorting by a field not allowed")
    void testSortNotAllowed() throws Exception {
        list(alice, "?sort=userId,asc")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("sort"));
    }

    @Test
    @DisplayName("It rejects an unknown status filter")
    void testUnknownStatus() throws Exception {
        list(alice, "?status=BROKEN")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("status"));
    }

    @Test
    @DisplayName("It lists only the user's own equipment")
    void testOnlyOwnEquipment() throws Exception {
        create(alice, "ELECTRIC_GUITAR", "Fender", "Stratocaster");
        TestUser bob = AuthTestSupport.bob(mvc);
        create(bob, "BASS_GUITAR", "Ibanez", "SR500");

        list(bob, "")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].brand").value(contains("Ibanez")))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    @DisplayName("It requires authentication")
    void testUnauthenticated() throws Exception {
        mvc.perform(get(URL))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    private String create(TestUser user, String type, String brand, String model) throws Exception {
        String body = mvc.perform(user.authorize(post(URL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"equipmentType":"%s","brand":"%s","model":"%s","stringDetails":{}}
                                """.formatted(type, brand, model)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private ResultActions list(TestUser user, String query) throws Exception {
        return mvc.perform(user.authorize(get(URL + query)));
    }
}