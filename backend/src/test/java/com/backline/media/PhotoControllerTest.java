package com.backline.media;

import static org.hamcrest.Matchers.containsString;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.backline.support.AuthTestSupport.TestUser;
import com.jayway.jsonpath.JsonPath;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;

class PhotoControllerTest extends AbstractApiTest {

    private TestUser alice;
    private String photosUrl;

    @BeforeEach
    void setUp() throws Exception {
        alice = AuthTestSupport.alice(mvc);
        photosUrl = "/api/v1/equipment/" + createEquipment() + "/photos";
    }

    @Test
    @DisplayName("It uploads a photo")
    void testUpload() throws Exception {
        mvc.perform(uploadRequest("tele.jpg"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.originalFilename").value("tele.jpg"))
                .andExpect(jsonPath("$.contentType").value("image/jpeg"))
                .andExpect(jsonPath("$.sortOrder").value(0))
                .andExpect(jsonPath("$.storageKey").doesNotExist())
                .andExpect(jsonPath("$.thumbnailKey").doesNotExist());
    }

    @Test
    @DisplayName("It lists the photos in order")
    void testList() throws Exception {
        upload("front.jpg");
        upload("back.jpg");

        mvc.perform(alice.authorize(get(photosUrl)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].originalFilename").value("front.jpg"))
                .andExpect(jsonPath("$[1].originalFilename").value("back.jpg"));
    }

    @Test
    @DisplayName("It serves the thumbnail as a private image")
    void testThumbnail() throws Exception {
        String id = upload("tele.jpg");

        byte[] body = mvc.perform(
                        alice.authorize(get(photosUrl + "/" + id + "/file").param("size", "thumb")))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "image/jpeg"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("Cache-Control", containsString("private")))
                .andReturn()
                .getResponse()
                .getContentAsByteArray();

        assertNotNull(decode(body));
    }

    @Test
    @DisplayName("It serves the full image")
    void testFullImage() throws Exception {
        String id = upload("tele.jpg");

        byte[] body = mvc.perform(
                        alice.authorize(get(photosUrl + "/" + id + "/file").param("size", "full")))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsByteArray();

        assertEquals(32, decode(body).getWidth());
    }

    @Test
    @DisplayName("It rejects an unknown image size")
    void testInvalidSize() throws Exception {
        String id = upload("tele.jpg");

        mvc.perform(alice.authorize(get(photosUrl + "/" + id + "/file").param("size", "huge")))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("It changes the caption")
    void testCaption() throws Exception {
        String id = upload("tele.jpg");

        mvc.perform(alice.authorize(patch(photosUrl + "/" + id))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"caption":"  Headstock detail  "}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.caption").value("Headstock detail"));
    }

    @Test
    @DisplayName("It rejects a caption that is too long")
    void testCaptionTooLong() throws Exception {
        String id = upload("tele.jpg");

        mvc.perform(alice.authorize(patch(photosUrl + "/" + id))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"caption":"%s"}
                                """.formatted("a".repeat(256))))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("It reorders the photos")
    void testReorder() throws Exception {
        String front = upload("front.jpg");
        String back = upload("back.jpg");

        mvc.perform(alice.authorize(put(photosUrl + "/order"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"photoIds":["%s","%s"]}
                                """.formatted(back, front)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(back))
                .andExpect(jsonPath("$[0].sortOrder").value(0))
                .andExpect(jsonPath("$[1].id").value(front));
    }

    @Test
    @DisplayName("It rejects an incomplete order")
    void testInvalidOrder() throws Exception {
        String front = upload("front.jpg");
        upload("back.jpg");

        mvc.perform(alice.authorize(put(photosUrl + "/order"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"photoIds":["%s"]}
                                """.formatted(front)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_PHOTO_ORDER"));
    }

    @Test
    @DisplayName("It deletes a photo")
    void testDelete() throws Exception {
        String id = upload("tele.jpg");

        mvc.perform(alice.authorize(delete(photosUrl + "/" + id))).andExpect(status().isNoContent());

        mvc.perform(alice.authorize(get(photosUrl + "/" + id + "/file")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("PHOTO_NOT_FOUND"));
    }

    @Test
    @DisplayName("It rejects an upload without a file")
    void testMissingFile() throws Exception {
        mvc.perform(multipart(photosUrl).header(HttpHeaders.AUTHORIZATION, bearer()))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("It requires authentication")
    void testUnauthenticated() throws Exception {
        mvc.perform(get(photosUrl)).andExpect(status().isUnauthorized());
    }

    private String upload(String filename) throws Exception {
        String response = mvc.perform(uploadRequest(filename))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(response, "$.id");
    }

    private MockMultipartHttpServletRequestBuilder uploadRequest(String filename) throws IOException {
        return multipart(photosUrl).file(file(filename, "tiny.jpg")).header(HttpHeaders.AUTHORIZATION, bearer());
    }

    private String bearer() {
        return "Bearer " + alice.accessToken();
    }

    private String createEquipment() throws Exception {
        String response = mvc.perform(alice.authorize(post("/api/v1/equipment"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"equipmentType":"ELECTRIC_GUITAR","brand":"Fender","model":"Telecaster",
                                 "stringDetails":{"numberOfStrings":6}}
                                """))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(response, "$.id");
    }

    private static MockMultipartFile file(String filename, String resource) throws IOException {
        try (InputStream in = PhotoControllerTest.class.getResourceAsStream("/images/" + resource)) {
            return new MockMultipartFile("file", filename, "image/jpeg", in.readAllBytes());
        }
    }

    private static BufferedImage decode(byte[] body) throws IOException {
        return ImageIO.read(new ByteArrayInputStream(body));
    }
}
