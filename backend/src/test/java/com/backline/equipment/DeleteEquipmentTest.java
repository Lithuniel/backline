package com.backline.equipment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.equipment.repository.EquipmentRepository;
import com.backline.equipment.service.EquipmentDeleting;
import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.backline.support.AuthTestSupport.TestUser;
import com.jayway.jsonpath.JsonPath;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.event.EventListener;
import org.springframework.http.MediaType;

class DeleteEquipmentTest extends AbstractApiTest {

    private static final String URL = "/api/v1/equipment";

    @Autowired
    private DeletionProbe probe;

    private TestUser alice;
    private String id;

    @BeforeEach
    void setUp() throws Exception {
        probe.clear();
        alice = AuthTestSupport.alice(mvc);
        id = create("Gibson", "Les Paul");
    }

    @Test
    @DisplayName("It deletes the equipment and its details")
    void testDelete() throws Exception {
        mvc.perform(alice.authorize(delete(URL + "/" + id))).andExpect(status().isNoContent());

        mvc.perform(alice.authorize(get(URL + "/" + id)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("EQUIPMENT_NOT_FOUND"));
    }

    @Test
    @DisplayName("It keeps the rest of the equipment")
    void testKeepsOthers() throws Exception {
        create("Fender", "Stratocaster");

        mvc.perform(alice.authorize(delete(URL + "/" + id))).andExpect(status().isNoContent());

        mvc.perform(alice.authorize(get(URL)))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].brand").value("Fender"));
    }

    @Test
    @DisplayName("It returns 404 when deleting twice")
    void testDeleteTwice() throws Exception {
        mvc.perform(alice.authorize(delete(URL + "/" + id))).andExpect(status().isNoContent());

        mvc.perform(alice.authorize(delete(URL + "/" + id)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("EQUIPMENT_NOT_FOUND"));
    }

    @Test
    @DisplayName("It announces the deletion while the equipment still exists")
    void testPublishesEvent() throws Exception {
        mvc.perform(alice.authorize(delete(URL + "/" + id))).andExpect(status().isNoContent());

        assertEquals(1, probe.events.size());
        assertEquals(id, probe.events.getFirst().equipmentId().toString());
        assertNotNull(probe.events.getFirst().userId());
        assertTrue(probe.existedAtEvent);
    }

    @Test
    @DisplayName("It announces nothing for unknown equipment")
    void testNotFound() throws Exception {
        mvc.perform(alice.authorize(delete(URL + "/7f3c9a2e-4b1d-4e8f-9a6c-2d5e8b1f3a7c")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("EQUIPMENT_NOT_FOUND"));

        assertTrue(probe.events.isEmpty());
    }

    @Test
    @DisplayName("It requires authentication")
    void testUnauthenticated() throws Exception {
        mvc.perform(delete(URL + "/" + id))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHENTICATED"));

        assertTrue(probe.events.isEmpty());
    }

    private String create(String brand, String model) throws Exception {
        String response = mvc.perform(alice.authorize(post(URL))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"equipmentType":"ELECTRIC_GUITAR","brand":"%s","model":"%s",
                                 "stringDetails":{"numberOfStrings":6}}
                                """.formatted(brand, model)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(response, "$.id");
    }

    @TestConfiguration
    static class ProbeConfig {

        @Bean
        DeletionProbe deletionProbe(EquipmentRepository equipment) {
            return new DeletionProbe(equipment);
        }
    }

    static class DeletionProbe {

        private final EquipmentRepository equipment;
        private final List<EquipmentDeleting> events = new ArrayList<>();
        private boolean existedAtEvent;

        DeletionProbe(EquipmentRepository equipment) {
            this.equipment = equipment;
        }

        @EventListener
        void on(EquipmentDeleting event) {
            events.add(event);
            existedAtEvent = equipment
                    .findByIdAndUserId(event.equipmentId(), event.userId())
                    .isPresent();
        }

        void clear() {
            events.clear();
            existedAtEvent = false;
        }
    }
}
