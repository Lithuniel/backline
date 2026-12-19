package com.backline.equipment;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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

class EquipmentIsolationTest extends AbstractApiTest {

    private static final String URL = "/api/v1/equipment";

    private TestUser alice;
    private TestUser bob;
    private String aliceGuitar;

    @BeforeEach
    void setUp() throws Exception {
        alice = AuthTestSupport.alice(mvc);
        bob = AuthTestSupport.bob(mvc);
        String response = mvc.perform(alice.authorize(post(URL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"equipmentType":"ELECTRIC_GUITAR","brand":"Gibson","model":"Les Paul",
                                 "serialNumber":"GB777","stringDetails":{"numberOfStrings":6}}
                                """))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        aliceGuitar = JsonPath.read(response, "$.id");
    }

    @Test
    @DisplayName("It hides another user's equipment on read")
    void testGet() throws Exception {
        expectNotFound(mvc.perform(bob.authorize(get(URL + "/" + aliceGuitar))));
    }

    @Test
    @DisplayName("It hides another user's equipment on update")
    void testUpdate() throws Exception {
        expectNotFound(mvc.perform(bob.authorize(put(URL + "/" + aliceGuitar))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"version":0,"equipmentType":"ELECTRIC_GUITAR","brand":"Hacked","model":"Les Paul",
                         "stringDetails":{}}
                        """)));

        assertUntouched();
    }

    @Test
    @DisplayName("It hides another user's equipment on status change")
    void testChangeStatus() throws Exception {
        expectNotFound(mvc.perform(bob.authorize(patch(URL + "/" + aliceGuitar + "/status"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"status":"STOLEN","version":0}
                        """)));

        assertUntouched();
    }

    @Test
    @DisplayName("It hides another user's equipment on delete")
    void testDelete() throws Exception {
        expectNotFound(mvc.perform(bob.authorize(delete(URL + "/" + aliceGuitar))));

        assertUntouched();
    }

    @Test
    @DisplayName("It leaves another user's equipment out of the list")
    void testList() throws Exception {
        mvc.perform(bob.authorize(get(URL + "?q=gibson")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0))
                .andExpect(jsonPath("$.content").isEmpty());
    }

    @Test
    @DisplayName("It answers the same as for unknown equipment")
    void testSameAsUnknown() throws Exception {
        String foreign = mvc.perform(bob.authorize(get(URL + "/" + aliceGuitar)))
                .andReturn()
                .getResponse()
                .getContentAsString();
        String unknown = mvc.perform(bob.authorize(get(URL + "/7f3c9a2e-4b1d-4e8f-9a6c-2d5e8b1f3a7c")))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String unknownDetail = JsonPath.read(unknown, "$.detail");
        String foreignDetail = JsonPath.read(foreign, "$.detail");
        org.junit.jupiter.api.Assertions.assertEquals(unknownDetail, foreignDetail);
    }

    private void expectNotFound(ResultActions result) throws Exception {
        result.andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("EQUIPMENT_NOT_FOUND"))
                .andExpect(jsonPath("$.detail").value(not(containsString(aliceGuitar))))
                .andExpect(jsonPath("$.brand").doesNotExist());
    }

    private void assertUntouched() throws Exception {
        mvc.perform(alice.authorize(get(URL + "/" + aliceGuitar)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.brand").value("Gibson"))
                .andExpect(jsonPath("$.ownershipStatus").value("OWNED"))
                .andExpect(jsonPath("$.version").value(0));
    }
}
