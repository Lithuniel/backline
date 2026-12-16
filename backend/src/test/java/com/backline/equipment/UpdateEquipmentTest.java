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

class UpdateEquipmentTest extends AbstractApiTest {

    private static final String URL = "/api/v1/equipment";

    private static final String STRAT = """
            {"version":%d,"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Stratocaster",
             "serialNumber":"US123","color":"Sunburst","stringDetails":{"numberOfStrings":6}}
            """;

    private TestUser alice;
    private String id;

    @BeforeEach
    void setUp() throws Exception {
        alice = AuthTestSupport.alice(mvc);
        id = create(alice, """
                {"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Stratocaster",
                 "serialNumber":"US123","color":"Sunburst","notes":"Bought in Madrid",
                 "stringDetails":{"numberOfStrings":6}}
                """);
    }

    @Test
    @DisplayName("It updates the equipment and returns the new version")
    void testUpdate() throws Exception {
        update(id, """
                {"version":0,"equipmentType":"ELECTRIC_GUITAR","brand":" Fender ","model":"Stratocaster Plus",
                 "serialNumber":"US123","color":"Black","weightKg":3.4,
                 "stringDetails":{"numberOfStrings":6,"handedness":"LEFT","finishType":"POLYURETHANE"}}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.brand").value("Fender"))
                .andExpect(jsonPath("$.model").value("Stratocaster Plus"))
                .andExpect(jsonPath("$.color").value("Black"))
                .andExpect(jsonPath("$.weightKg").value(3.4))
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.stringDetails.handedness").value("LEFT"))
                .andExpect(jsonPath("$.stringDetails.finishType").value("POLYURETHANE"))
                .andExpect(jsonPath("$.userId").doesNotExist());
    }

    @Test
    @DisplayName("It clears the fields not sent")
    void testReplacesWholeResource() throws Exception {
        update(id, """
                {"version":0,"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Stratocaster",
                 "stringDetails":{"numberOfStrings":6}}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serialNumber").doesNotExist())
                .andExpect(jsonPath("$.color").doesNotExist())
                .andExpect(jsonPath("$.notes").doesNotExist());
    }

    @Test
    @DisplayName("It rejects a stale version")
    void testStaleVersion() throws Exception {
        update(id, STRAT.formatted(0)).andExpect(status().isOk());

        update(id, STRAT.formatted(0))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("VERSION_CONFLICT"));
    }

        @Test
    @DisplayName("It bumps the version when only the details change")
    void testDetailsOnly() throws Exception {
        String sameWithSevenStrings = """
                {"version":%d,"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Stratocaster",
                 "serialNumber":"US123","color":"Sunburst","notes":"Bought in Madrid",
                 "stringDetails":{"numberOfStrings":7}}
                """;

        update(id, sameWithSevenStrings.formatted(0))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stringDetails.numberOfStrings").value(7))
                .andExpect(jsonPath("$.version").value(1));

        update(id, sameWithSevenStrings.formatted(0))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("VERSION_CONFLICT"));
    }

    @Test
    @DisplayName("It requires the version")
    void testMissingVersion() throws Exception {
        update(id, """
                {"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Stratocaster",
                 "stringDetails":{}}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("version"));
    }

    @Test
    @DisplayName("It allows another type of the same family")
    void testTypeWithinFamily() throws Exception {
        update(id, """
                {"version":0,"equipmentType":"BASS_GUITAR","brand":"Fender","model":"Precision",
                 "stringDetails":{"numberOfStrings":4}}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.equipmentType").value("BASS_GUITAR"))
                .andExpect(jsonPath("$.stringDetails.numberOfStrings").value(4));
    }

    @Test
    @DisplayName("It does not warn about its own serial")
    void testOwnSerial() throws Exception {
        update(id, STRAT.formatted(0))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.warnings").isEmpty());
    }

    @Test
    @DisplayName("It warns about a serial used by other equipment")
    void testDuplicateSerial() throws Exception {
        String other = create(alice, """
                {"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Telecaster",
                 "serialNumber":"US999","stringDetails":{}}
                """);

        update(other, """
                {"version":0,"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Telecaster",
                 "serialNumber":"US123","stringDetails":{}}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.warnings[0]").value("DUPLICATE_SERIAL_NUMBER"));
    }

    @Test
    @DisplayName("It ignores the status sent in the body")
    void testIgnoresStatus() throws Exception {
        update(id, """
                {"version":0,"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Stratocaster",
                 "ownershipStatus":"STOLEN","stringDetails":{}}
                """)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ownershipStatus").value("OWNED"));
    }

    @Test
    @DisplayName("It rejects an invalid body")
    void testInvalidBody() throws Exception {
        update(id, """
                {"version":0,"equipmentType":"ELECTRIC_GUITAR","brand":"   ","model":"Stratocaster",
                 "stringDetails":{}}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("brand"));
    }

    @Test
    @DisplayName("It returns 404 for unknown equipment")
    void testNotFound() throws Exception {
        update("7f3c9a2e-4b1d-4e8f-9a6c-2d5e8b1f3a7c", STRAT.formatted(0))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("EQUIPMENT_NOT_FOUND"));
    }

    @Test
    @DisplayName("It requires authentication")
    void testUnauthenticated() throws Exception {
        mvc.perform(put(URL + "/" + id)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(STRAT.formatted(0)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    private String create(TestUser user, String body) throws Exception {
        String response = mvc.perform(user.authorize(post(URL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(response, "$.id");
    }

    private ResultActions update(String equipmentId, String body) throws Exception {
        return mvc.perform(alice.authorize(put(URL + "/" + equipmentId))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }
}