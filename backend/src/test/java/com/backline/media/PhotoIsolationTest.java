package com.backline.media;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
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

class PhotoIsolationTest extends AbstractApiTest {

    private TestUser alice;
    private TestUser bob;
    private String alicePhotos;
    private String alicePhoto;
    private String bobPhotos;

    @BeforeEach
    void setUp() throws Exception {
        alice = AuthTestSupport.alice(mvc);
        bob = AuthTestSupport.bob(mvc);
        alicePhotos = photosUrl(alice);
        bobPhotos = photosUrl(bob);
        String response = mvc.perform(multipart(alicePhotos)
                        .file(image())
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + alice.accessToken()))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        alicePhoto = JsonPath.read(response, "$.id");
    }

    @Test
    @DisplayName("It hides another user's photos on list")
    void testList() throws Exception {
        expectEquipmentNotFound(mvc.perform(bob.authorize(get(alicePhotos))));
    }

    @Test
    @DisplayName("It rejects an upload to another user's equipment")
    void testUpload() throws Exception {
        expectEquipmentNotFound(mvc.perform(
                multipart(alicePhotos).file(image()).header(HttpHeaders.AUTHORIZATION, "Bearer " + bob.accessToken())));

        assertPhotoCount(1);
    }

    @Test
    @DisplayName("It hides another user's photo file")
    void testFile() throws Exception {
        expectEquipmentNotFound(mvc.perform(bob.authorize(get(alicePhotos + "/" + alicePhoto + "/file"))));
    }

    @Test
    @DisplayName("It hides another user's photo on caption change")
    void testCaption() throws Exception {
        expectEquipmentNotFound(mvc.perform(bob.authorize(patch(alicePhotos + "/" + alicePhoto))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"caption":"Hacked"}
                        """)));

        mvc.perform(alice.authorize(get(alicePhotos)))
                .andExpect(jsonPath("$[0].caption").doesNotExist());
    }

    @Test
    @DisplayName("It hides another user's photos on reorder")
    void testReorder() throws Exception {
        expectEquipmentNotFound(mvc.perform(bob.authorize(put(alicePhotos + "/order"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"photoIds":["%s"]}
                        """.formatted(alicePhoto))));
    }

    @Test
    @DisplayName("It hides another user's photo on delete")
    void testDelete() throws Exception {
        expectEquipmentNotFound(mvc.perform(bob.authorize(delete(alicePhotos + "/" + alicePhoto))));

        assertPhotoCount(1);
    }

    @Test
    @DisplayName("It hides another user's photo behind own equipment")
    void testCrossFile() throws Exception {
        expectPhotoNotFound(mvc.perform(bob.authorize(get(bobPhotos + "/" + alicePhoto + "/file"))));
    }

    @Test
    @DisplayName("It does not delete another user's photo behind own equipment")
    void testCrossDelete() throws Exception {
        expectPhotoNotFound(mvc.perform(bob.authorize(delete(bobPhotos + "/" + alicePhoto))));

        assertPhotoCount(1);
    }

    @Test
    @DisplayName("It does not reorder another user's photo behind own equipment")
    void testCrossReorder() throws Exception {
        mvc.perform(bob.authorize(put(bobPhotos + "/order"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"photoIds":["%s"]}
                                """.formatted(alicePhoto)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PHOTO_ORDER"));
    }

    @Test
    @DisplayName("It hides a photo under another equipment of the same user")
    void testOtherEquipment() throws Exception {
        String otherPhotos = photosUrl(alice);

        expectPhotoNotFound(mvc.perform(alice.authorize(get(otherPhotos + "/" + alicePhoto + "/file"))));
    }

    private void expectEquipmentNotFound(ResultActions result) throws Exception {
        result.andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("EQUIPMENT_NOT_FOUND"))
                .andExpect(jsonPath("$.originalFilename").doesNotExist());
    }

    private void expectPhotoNotFound(ResultActions result) throws Exception {
        result.andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("PHOTO_NOT_FOUND"))
                .andExpect(jsonPath("$.originalFilename").doesNotExist());
    }

    private void assertPhotoCount(int expected) throws Exception {
        mvc.perform(alice.authorize(get(alicePhotos)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(expected));
    }

    private String photosUrl(TestUser user) throws Exception {
        String response = mvc.perform(user.authorize(post("/api/v1/equipment"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"equipmentType":"ELECTRIC_GUITAR","brand":"Gibson","model":"SG",
                                 "stringDetails":{"numberOfStrings":6}}
                                """))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return "/api/v1/equipment/" + JsonPath.read(response, "$.id") + "/photos";
    }

    private static MockMultipartFile image() throws IOException {
        try (InputStream in = PhotoIsolationTest.class.getResourceAsStream("/images/tiny.jpg")) {
            return new MockMultipartFile("file", "private.jpg", "image/jpeg", in.readAllBytes());
        }
    }
}
