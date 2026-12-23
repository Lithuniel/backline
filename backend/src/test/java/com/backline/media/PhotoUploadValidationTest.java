package com.backline.media;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.backline.support.AbstractApiTest;
import com.backline.support.AuthTestSupport;
import com.backline.support.AuthTestSupport.TestUser;
import com.jayway.jsonpath.JsonPath;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.ResultActions;

class PhotoUploadValidationTest extends AbstractApiTest {

    private static final int MAX_SIZE_BYTES = 10_485_760;
    private static final int LIMIT = 15;

    private TestUser alice;
    private String photosUrl;

    @BeforeEach
    void setUp() throws Exception {
        alice = AuthTestSupport.alice(mvc);
        String response = mvc.perform(alice.authorize(post("/api/v1/equipment"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"equipmentType":"BASS_GUITAR","brand":"Fender","model":"Precision",
                                 "stringDetails":{"numberOfStrings":4}}
                                """))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        photosUrl = "/api/v1/equipment/" + JsonPath.read(response, "$.id") + "/photos";
    }

    @Test
    @DisplayName("It accepts a PNG and keeps its format")
    void testPng() throws Exception {
        upload(file("shot.png", "image/png", image("tiny.png")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.contentType").value("image/png"));
    }

    @Test
    @DisplayName("It rejects a text file")
    void testText() throws Exception {
        byte[] content = "not an image".getBytes(StandardCharsets.UTF_8);

        expectUnsupported(upload(file("notes.txt", "text/plain", content)));
    }

    @Test
    @DisplayName("It rejects a text file that claims to be a JPEG")
    void testFakeJpeg() throws Exception {
        expectUnsupported(upload(file("photo.jpg", "image/jpeg", image("fake.jpg"))));
    }

    @Test
    @DisplayName("It rejects a WebP image")
    void testWebp() throws Exception {
        expectUnsupported(upload(file("photo.webp", "image/webp", image("valid.webp"))));
    }

    @Test
    @DisplayName("It rejects an empty file")
    void testEmpty() throws Exception {
        expectUnsupported(upload(file("empty.jpg", "image/jpeg", new byte[0])));
    }

    @Test
    @DisplayName("It rejects a file over the size limit")
    void testTooLarge() throws Exception {
        upload(file("big.jpg", "image/jpeg", new byte[MAX_SIZE_BYTES + 1]))
                .andExpect(status().isContentTooLarge())
                .andExpect(jsonPath("$.code").value("FILE_TOO_LARGE"));
    }

    @Test
    @DisplayName("It rejects an image with too many pixels")
    void testHugeDimensions() throws Exception {
        upload(file("huge.png", "image/png", image("huge-dimensions.png")))
                .andExpect(status().isContentTooLarge())
                .andExpect(jsonPath("$.code").value("IMAGE_TOO_LARGE"));
    }

    @Test
    @DisplayName("It rejects a photo over the limit per equipment")
    void testLimit() throws Exception {
        byte[] content = image("tiny.jpg");
        for (int i = 0; i < LIMIT; i++) {
            upload(file("photo.jpg", "image/jpeg", content)).andExpect(status().isCreated());
        }

        upload(file("extra.jpg", "image/jpeg", content))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("PHOTO_LIMIT_REACHED"));

        mvc.perform(alice.authorize(get(photosUrl)))
                .andExpect(jsonPath("$.length()").value(LIMIT));
    }

    private ResultActions upload(MockMultipartFile file) throws Exception {
        return mvc.perform(
                multipart(photosUrl).file(file).header(HttpHeaders.AUTHORIZATION, "Bearer " + alice.accessToken()));
    }

    private void expectUnsupported(ResultActions result) throws Exception {
        result.andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_IMAGE"));
    }

    private static MockMultipartFile file(String filename, String contentType, byte[] content) {
        return new MockMultipartFile("file", filename, contentType, content);
    }

    private static byte[] image(String name) throws IOException {
        try (InputStream in = PhotoUploadValidationTest.class.getResourceAsStream("/images/" + name)) {
            return in.readAllBytes();
        }
    }
}
