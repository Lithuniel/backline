package com.backline.equipment;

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

class EquipmentStatusTest extends AbstractApiTest {

    private static final String URL = "/api/v1/equipment";

    private TestUser alice;
    private String id;

    @BeforeEach
    void setUp() throws Exception {
        alice = AuthTestSupport.alice(mvc);
        String response = mvc.perform(alice.authorize(post(URL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"equipmentType":"ELECTRIC_GUITAR","brand":"Gibson","model":"Les Paul",
                                 "stringDetails":{"numberOfStrings":6}}
                                """))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        id = JsonPath.read(response, "$.id");
    }

    @Test
    @DisplayName("It marks owned equipment as stolen")
    void testMarkStolen() throws Exception {
        changeStatus(id, "STOLEN", 0)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.ownershipStatus").value("STOLEN"))
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.stringDetails.numberOfStrings").value(6));
    }

    @Test
    @DisplayName("It marks owned equipment as lost")
    void testMarkLost() throws Exception {
        changeStatus(id, "LOST", 0)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ownershipStatus").value("LOST"));
    }

    @Test
    @DisplayName("It recovers stolen equipment")
    void testRecover() throws Exception {
        changeStatus(id, "STOLEN", 0).andExpect(status().isOk());

        changeStatus(id, "OWNED", 1)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ownershipStatus").value("OWNED"))
                .andExpect(jsonPath("$.version").value(2));
    }

    @Test
    @DisplayName("It rejects a manual sale")
    void testSoldNotManual() throws Exception {
        changeStatus(id, "SOLD", 0)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));
    }

    @Test
    @DisplayName("It rejects going from stolen to lost")
    void testStolenToLost() throws Exception {
        changeStatus(id, "STOLEN", 0).andExpect(status().isOk());

        changeStatus(id, "LOST", 1)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));
    }

    @Test
    @DisplayName("It rejects the same status")
    void testSameStatus() throws Exception {
        changeStatus(id, "OWNED", 0)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_STATUS_TRANSITION"));
    }

    @Test
    @DisplayName("It rejects a stale version")
    void testStaleVersion() throws Exception {
        changeStatus(id, "STOLEN", 0).andExpect(status().isOk());

        changeStatus(id, "OWNED", 0)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("VERSION_CONFLICT"));
    }

    @Test
    @DisplayName("It requires the status")
    void testMissingStatus() throws Exception {
        patchBody(id, """
                {"version":0}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.errors[0].field").value("status"));
    }

    @Test
    @DisplayName("It rejects an unknown status")
    void testUnknownStatus() throws Exception {
        patchBody(id, """
                {"status":"BROKEN","version":0}
                """)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    @DisplayName("It returns 404 for unknown equipment")
    void testNotFound() throws Exception {
        changeStatus("7f3c9a2e-4b1d-4e8f-9a6c-2d5e8b1f3a7c", "STOLEN", 0)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("EQUIPMENT_NOT_FOUND"));
    }

    @Test
    @DisplayName("It requires authentication")
    void testUnauthenticated() throws Exception {
        mvc.perform(patch(URL + "/" + id + "/status")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"status":"STOLEN","version":0}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));
    }

    private ResultActions changeStatus(String equipmentId, String newStatus, long version) throws Exception {
        return patchBody(equipmentId, """
                {"status":"%s","version":%d}
                """.formatted(newStatus, version));
    }

    private ResultActions patchBody(String equipmentId, String body) throws Exception {
        return mvc.perform(alice.authorize(patch(URL + "/" + equipmentId + "/status"))
                .contentType(MediaType.APPLICATION_JSON)
                .content(body));
    }
}
