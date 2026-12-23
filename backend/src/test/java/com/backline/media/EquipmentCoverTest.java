package com.backline.media;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.backline.support.AuthTestSupport.TestUser;
import com.jayway.jsonpath.JsonPath;
import java.io.IOException;
import java.io.InputStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

class EquipmentCoverTest extends AbstractApiTest {

    private static final String URL = "/api/v1/equipment";

    private TestUser alice;
    private String guitar;

    @BeforeEach
    void setUp() throws Exception {
        alice = AuthTestSupport.alice(mvc);
        guitar = create(alice, "Gibson", "Les Paul");
    }

    @Test
    @DisplayName("It shows no cover without photos")
    void testNoCover() throws Exception {
        list(alice).andExpect(jsonPath("$.content[0].coverPhotoId").doesNotExist());
    }

    @Test
    @DisplayName("It uses the first photo as cover")
    void testFirstPhoto() throws Exception {
        String first = upload(guitar);
        upload(guitar);

        list(alice).andExpect(jsonPath("$.content[0].coverPhotoId").value(first));
    }

    @Test
    @DisplayName("It changes the cover after a reorder")
    void testReorder() throws Exception {
        String first = upload(guitar);
        String second = upload(guitar);

        mvc.perform(alice.authorize(put(URL + "/" + guitar + "/photos/order"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"photoIds":["%s","%s"]}
                                """.formatted(second, first)))
                .andExpect(status().isOk());

        list(alice).andExpect(jsonPath("$.content[0].coverPhotoId").value(second));
    }

    @Test
    @DisplayName("It gives each equipment its own cover")
    void testSeveralEquipment() throws Exception {
        String bass = create(alice, "Fender", "Precision");
        String guitarCover = upload(guitar);
        String bassCover = upload(bass);

        mvc.perform(alice.authorize(get(URL + "?sort=brand,asc")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(bass))
                .andExpect(jsonPath("$.content[0].coverPhotoId").value(bassCover))
                .andExpect(jsonPath("$.content[1].id").value(guitar))
                .andExpect(jsonPath("$.content[1].coverPhotoId").value(guitarCover));
    }

    @Test
    @DisplayName("It never shows another user's cover")
    void testOtherUser() throws Exception {
        upload(guitar);
        TestUser bob = AuthTestSupport.bob(mvc);
        create(bob, "Ibanez", "RG");

        list(bob)
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].coverPhotoId").doesNotExist());
    }

    private ResultActions list(TestUser user) throws Exception {
        return mvc.perform(user.authorize(get(URL))).andExpect(status().isOk());
    }

    private String create(TestUser user, String brand, String model) throws Exception {
        String response = mvc.perform(user.authorize(post(URL))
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

    private String upload(String equipmentId) throws Exception {
        String response = mvc.perform(multipart(URL + "/" + equipmentId + "/photos")
                        .file(image())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + alice.accessToken()))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(response, "$.id");
    }

    private static MockMultipartFile image() throws IOException {
        try (InputStream in = EquipmentCoverTest.class.getResourceAsStream("/images/tiny.jpg")) {
            return new MockMultipartFile("file", "cover.jpg", "image/jpeg", in.readAllBytes());
        }
    }
}
