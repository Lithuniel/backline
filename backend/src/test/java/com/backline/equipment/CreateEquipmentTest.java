package com.backline.equipment;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.backline.support.AuthTestSupport.TestUser;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

class CreateEquipmentTest extends AbstractApiTest {

    private static final String GUITAR = """
            {"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Stratocaster",
             "serialNumber":"US123","stringDetails":{}}
            """;

    @Test
    @DisplayName("It creates a guitar with its details")
    void testCreate() throws Exception {
        TestUser alice = AuthTestSupport.alice(mvc);

        create(alice, """
                {"equipmentType":"ELECTRIC_GUITAR","brand":" Fender ","model":"Stratocaster",
                 "serialNumber":"US123","manufactureYear":1998,"color":"Sunburst","weightKg":3.6,
                 "acquisitionType":"PURCHASE","acquisitionDate":"2015-06-20","acquisitionValue":1250.00,
                 "hasCase":true,"caseNotes":"Tweed hard case",
                 "stringDetails":{"numberOfStrings":6,"handedness":"RIGHT","finishType":"NITROCELLULOSE"}}
                """)
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", containsString("/api/v1/equipment/")))
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.brand").value("Fender"))
                .andExpect(jsonPath("$.manufactureYear").value(1998))
                .andExpect(jsonPath("$.weightKg").value(3.6))
                .andExpect(jsonPath("$.acquisitionDate").value("2015-06-20"))
                .andExpect(jsonPath("$.caseNotes").value("Tweed hard case"))
                .andExpect(jsonPath("$.ownershipStatus").value("OWNED"))
                .andExpect(jsonPath("$.version").value(0))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.stringDetails.numberOfStrings").value(6))
                .andExpect(jsonPath("$.stringDetails.finishType").value("NITROCELLULOSE"))
                .andExpect(jsonPath("$.warnings").isEmpty())
                .andExpect(jsonPath("$.userId").doesNotExist());
    }

    @Test
    @DisplayName("It requires authentication")
    void testUnauthenticated() throws Exception {
        mvc.perform(post("/api/v1/equipment")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(GUITAR))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    @Test
    @DisplayName("It ignores owner, status and version sent by the client")
    void testIgnoresControlFields() throws Exception {
        TestUser alice = AuthTestSupport.alice(mvc);

        create(alice, """
                {"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Stratocaster",
                 "userId":"a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d","ownershipStatus":"STOLEN","version":7,
                 "stringDetails":{}}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ownershipStatus").value("OWNED"))
                .andExpect(jsonPath("$.version").value(0));
    }

    @Test
    @DisplayName("It warns about a repeated brand and serial but saves it")
    void testDuplicateSerialWarning() throws Exception {
        TestUser alice = AuthTestSupport.alice(mvc);
        create(alice, GUITAR);

        create(alice, GUITAR)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.warnings[0]").value("DUPLICATE_SERIAL_NUMBER"));
    }

    @Test
    @DisplayName("It does not warn about another user's serial")
    void testOtherUserSerial() throws Exception {
        create(AuthTestSupport.alice(mvc), GUITAR);

        create(AuthTestSupport.bob(mvc), GUITAR)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.warnings").isEmpty());
    }

    @Test
    @DisplayName("It warns when made after it was acquired")
    void testManufactureAfterAcquisition() throws Exception {
        create(AuthTestSupport.alice(mvc), """
                {"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Custom Shop",
                 "manufactureYear":2011,"acquisitionDate":"2010-05-01","stringDetails":{}}
                """)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.warnings[0]").value("MANUFACTURE_AFTER_ACQUISITION"));
    }

    @Test
    @DisplayName("It requires string details for a guitar")
    void testMissingDetails() throws Exception {
        create(AuthTestSupport.alice(mvc), """
                {"equipmentType":"BASS_GUITAR","brand":"Fender","model":"Precision"}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_EQUIPMENT_DETAILS"));
    }

    @Test
    @DisplayName("It rejects a guitar heavier than the family limit")
    void testTooHeavy() throws Exception {
        create(AuthTestSupport.alice(mvc), """
                {"equipmentType":"BASS_GUITAR","brand":"Fender","model":"Precision",
                 "weightKg":10.5,"stringDetails":{}}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_EQUIPMENT_DETAILS"));
    }

    @Test
    @DisplayName("It rejects a future acquisition date")
    void testFutureAcquisition() throws Exception {
        create(AuthTestSupport.alice(mvc), """
                {"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Stratocaster",
                 "acquisitionDate":"2999-01-01","stringDetails":{}}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("acquisitionDate"));
    }

    @Test
    @DisplayName("It rejects an unknown equipment type")
    void testUnknownType() throws Exception {
        create(AuthTestSupport.alice(mvc), """
                {"equipmentType":"BANJO","brand":"Deering","model":"Goodtime","stringDetails":{}}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    private ResultActions create(TestUser user, String body) throws Exception {
        return mvc.perform(user.authorize(post("/api/v1/equipment"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }
}
