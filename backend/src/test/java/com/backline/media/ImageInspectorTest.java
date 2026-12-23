package com.backline.media;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.backline.media.service.ImageFormat;
import com.backline.media.service.ImageInfo;
import com.backline.media.service.ImageInspector;
import com.backline.media.service.exception.ImageTooLargeException;
import com.backline.media.service.exception.UnsupportedImageException;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class ImageInspectorTest {

    private static final long MAX_PIXELS = 30_000_000L;

    private final ImageInspector inspector = new ImageInspector(MAX_PIXELS);

    @Test
    @DisplayName("It detects a jpeg by its content")
    void testJpeg() throws IOException {
        ImageInfo info = inspector.inspect(image("tiny.jpg"));

        assertEquals(new ImageInfo(ImageFormat.JPEG, 32, 16), info);
    }

    @Test
    @DisplayName("It detects a png by its content")
    void testPng() throws IOException {
        ImageInfo info = inspector.inspect(image("tiny.png"));

        assertEquals(new ImageInfo(ImageFormat.PNG, 32, 16), info);
    }

    @ParameterizedTest
    @ValueSource(strings = {"fake.jpg", "valid.webp"})
    @DisplayName("It rejects files that are not jpeg or png")
    void testUnsupportedFile(String name) throws IOException {
        byte[] content = image(name);

        assertThrows(UnsupportedImageException.class, () -> inspector.inspect(content));
    }

    @Test
    @DisplayName("It rejects other formats that java can read")
    void testGif() throws IOException {
        ByteArrayOutputStream gif = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(4, 4, BufferedImage.TYPE_INT_RGB), "gif", gif);
        byte[] content = gif.toByteArray();

        assertThrows(UnsupportedImageException.class, () -> inspector.inspect(content));
    }

    @Test
    @DisplayName("It rejects empty content")
    void testEmpty() {
        assertThrows(UnsupportedImageException.class, () -> inspector.inspect(new byte[0]));
    }

    @Test
    @DisplayName("It rejects a truncated image")
    void testTruncated() throws IOException {
        byte[] content = Arrays.copyOf(image("tiny.jpg"), 20);

        assertThrows(UnsupportedImageException.class, () -> inspector.inspect(content));
    }

    @Test
    @DisplayName("It rejects too many pixels without decoding")
    void testTooManyPixels() throws IOException {
        byte[] content = image("huge-dimensions.png");

        assertThrows(ImageTooLargeException.class, () -> inspector.inspect(content));
    }

    @Test
    @DisplayName("It accepts an image exactly at the limit")
    void testPixelLimit() throws IOException {
        byte[] content = image("tiny.png");

        assertEquals(ImageFormat.PNG, new ImageInspector(512).inspect(content).format());
        assertThrows(ImageTooLargeException.class, () -> new ImageInspector(511).inspect(content));
    }

    private static byte[] image(String name) throws IOException {
        try (InputStream in = ImageInspectorTest.class.getResourceAsStream("/images/" + name)) {
            return in.readAllBytes();
        }
    }
}
