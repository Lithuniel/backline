package com.backline.demo;

import static com.backline.support.AuthTestSupport.alice;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.account.service.DemoAccountService;
import com.backline.media.service.PhotoService;
import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport.TestUser;
import com.jayway.jsonpath.JsonPath;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;

@TestPropertySource(
        properties = {
            "backline.demo.enabled=true",
            "spring.datasource.url=jdbc:h2:mem:demo;MODE=MySQL;DB_CLOSE_DELAY=-1",
            "backline.storage.local.base-path=target/test-storage-demo"
        })
class DemoReadOnlyTest extends AbstractApiTest {

    private static final String EQUIPMENT = "/api/v1/equipment";

    @Autowired
    private DemoAccountService accounts;

    @Autowired
    private PhotoService photos;

    private String token;
    private String equipmentId;
    private String photoId;

    @BeforeEach
    void setUp() throws Exception {
        token = JsonPath.read(body(mvc.perform(post("/api/v1/auth/demo"))), "$.accessToken");
        equipmentId = JsonPath.read(body(asDemo(get(EQUIPMENT))), "$.content[0].id");
        photoId = photos.upload(accounts.ensureAccount(), UUID.fromString(equipmentId), "demo.jpg", image())
                .getId()
                .toString();
    }

    @Test
    @DisplayName("It opens a demo session without credentials or refresh token")
    void testDemoSession() throws Exception {
        mvc.perform(post("/api/v1/auth/demo"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresIn").value(7200))
                .andExpect(jsonPath("$.refreshToken").doesNotExist());
    }

    @Test
    @DisplayName("It lets the demo session read equipment and photos")
    void testReads() throws Exception {
        String item = EQUIPMENT + "/" + equipmentId;

        asDemo(get(EQUIPMENT)).andExpect(status().isOk());
        asDemo(get(item)).andExpect(status().isOk());
        asDemo(get(item + "/photos/" + photoId + "/file"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_JPEG));
    }

    @Test
    @DisplayName("It rejects every write of the demo session and changes nothing")
    void testWrites() throws Exception {
        String item = EQUIPMENT + "/" + equipmentId;
        String photo = item + "/photos/" + photoId;
        String listBefore = body(asDemo(get(EQUIPMENT)));
        String itemBefore = body(asDemo(get(item)));
        String photosBefore = body(asDemo(get(item + "/photos")));

        List<AbstractMockHttpServletRequestBuilder<?>> writes = List.of(
                json(post(EQUIPMENT)),
                json(put(item)),
                json(patch(item + "/status")),
                delete(item),
                multipart(item + "/photos").file("file", new byte[] {1}),
                json(put(item + "/photos/order")),
                json(patch(photo)),
                delete(photo),
                json(post("/api/v1/unknown")));
        for (AbstractMockHttpServletRequestBuilder<?> write : writes) {
            asDemo(write)
                    .andExpect(status().isForbidden())
                    .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON))
                    .andExpect(jsonPath("$.code").value("DEMO_READ_ONLY"));
        }

        asDemo(get(EQUIPMENT)).andExpect(content().json(listBefore));
        asDemo(get(item)).andExpect(content().json(itemBefore));
        asDemo(get(item + "/photos")).andExpect(content().json(photosBefore));
    }

    @Test
    @DisplayName("It does not affect the writes of other users")
    void testOtherUsers() throws Exception {
        TestUser alice = alice(mvc);

        mvc.perform(alice.authorize(post(EQUIPMENT))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"equipmentType":"ELECTRIC_GUITAR","brand":"Ibanez","model":"RG550","hasCase":false,"stringDetails":{}}
                                """))
                .andExpect(status().isCreated());
    }

    @Test
    @DisplayName("It hides demo equipment and photos from other users")
    void testIsolation() throws Exception {
        TestUser alice = alice(mvc);
        String item = EQUIPMENT + "/" + equipmentId;

        mvc.perform(alice.authorize(get(item))).andExpect(status().isNotFound());
        mvc.perform(alice.authorize(delete(item))).andExpect(status().isNotFound());
        mvc.perform(alice.authorize(get(item + "/photos/" + photoId + "/file"))).andExpect(status().isNotFound());
    }

    @Test
    @DisplayName("It hides the equipment of other users from the demo session")
    void testDemoCannotReadOthers() throws Exception {
        TestUser alice = alice(mvc);
        String created = body(mvc.perform(alice.authorize(post(EQUIPMENT))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"equipmentType":"BASS_GUITAR","brand":"Ibanez","model":"SR500","hasCase":false,"stringDetails":{}}
                        """)));
        String id = JsonPath.read(created, "$.id");

        asDemo(get(EQUIPMENT + "/" + id)).andExpect(status().isNotFound());
        assertFalse(body(asDemo(get(EQUIPMENT))).contains(id));
    }

    private ResultActions asDemo(AbstractMockHttpServletRequestBuilder<?> request) throws Exception {
        return mvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token));
    }

    private static AbstractMockHttpServletRequestBuilder<?> json(AbstractMockHttpServletRequestBuilder<?> request) {
        return request.contentType(MediaType.APPLICATION_JSON).content("{}");
    }

    private static byte[] image() throws IOException {
        return new ClassPathResource("images/tiny.jpg").getContentAsByteArray();
    }

    private static String body(ResultActions result) throws Exception {
        return result.andReturn().getResponse().getContentAsString();
    }
}
