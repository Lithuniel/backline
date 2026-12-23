package com.backline.media;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.media.service.ImageFormat;
import com.backline.media.service.ImageInspector;
import com.backline.media.service.ImageProcessor;
import com.backline.media.service.ProcessedImage;
import com.drew.imaging.ImageMetadataReader;
import com.drew.imaging.ImageProcessingException;
import com.drew.metadata.Metadata;
import com.drew.metadata.exif.ExifIFD0Directory;
import com.drew.metadata.exif.GpsDirectory;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ImageProcessorTest {

        private final ImageProcessor processor = new ImageProcessor(0.9f, 800, 400);

    @Test
    @DisplayName("It removes the gps location and all exif data")
    void testStripsMetadata() throws IOException, ImageProcessingException {
        ProcessedImage result = processor.process(image("with-gps.jpg"), ImageFormat.JPEG);

        for (byte[] file : new byte[][] {result.full(), result.thumbnail()}) {
            Metadata metadata = ImageMetadataReader.readMetadata(new ByteArrayInputStream(file));
            assertNull(metadata.getFirstDirectoryOfType(GpsDirectory.class));
            assertNull(metadata.getFirstDirectoryOfType(ExifIFD0Directory.class));
        }
    }

    @Test
    @DisplayName("It saves a phone photo upright")
    void testRotates() throws IOException {
        ProcessedImage result = processor.process(image("rotated-90.jpg"), ImageFormat.JPEG);

        BufferedImage full = decode(result.full());
        assertEquals(16, full.getWidth());
        assertEquals(32, full.getHeight());
        assertTrue(isRed(full.getRGB(8, 4)));
        assertTrue(isBlue(full.getRGB(8, 28)));
    }

    @ParameterizedTest
    @CsvSource({
        "1200, 600, 800, 400, 400, 200",
        "600, 1200, 400, 800, 200, 400",
        "700, 350, 700, 350, 400, 200",
        "32, 16, 32, 16, 32, 16"
    })
    @DisplayName("It fits the photo and the thumbnail in their sizes")
    void testSizes(int width, int height, int fullWidth, int fullHeight, int thumbWidth, int thumbHeight)
            throws IOException {
        ProcessedImage result = processor.process(jpeg(width, height), ImageFormat.JPEG);

        BufferedImage full = decode(result.full());
        BufferedImage thumbnail = decode(result.thumbnail());
        assertEquals(fullWidth, full.getWidth());
        assertEquals(fullHeight, full.getHeight());
        assertEquals(thumbWidth, thumbnail.getWidth());
        assertEquals(thumbHeight, thumbnail.getHeight());
    }

    @Test
    @DisplayName("It keeps a png transparent")
    void testPng() throws IOException {
        ProcessedImage result = processor.process(image("tiny.png"), ImageFormat.PNG);

        assertEquals(ImageFormat.PNG, formatOf(result.full()));
        assertEquals(ImageFormat.PNG, formatOf(result.thumbnail()));
        BufferedImage full = decode(result.full());
        assertEquals(0, full.getRGB(24, 8) >>> 24);
        assertEquals(255, full.getRGB(4, 8) >>> 24);
    }

    @Test
    @DisplayName("It saves a jpeg as jpeg")
    void testJpeg() throws IOException {
        ProcessedImage result = processor.process(image("tiny.jpg"), ImageFormat.JPEG);

        assertEquals(ImageFormat.JPEG, formatOf(result.full()));
        assertEquals(ImageFormat.JPEG, formatOf(result.thumbnail()));
    }

    private static ImageFormat formatOf(byte[] content) {
        return new ImageInspector(Long.MAX_VALUE).inspect(content).format();
    }

    private static boolean isRed(int rgb) {
        return ((rgb >> 16) & 0xFF) > 150 && (rgb & 0xFF) < 100;
    }

    private static boolean isBlue(int rgb) {
        return (rgb & 0xFF) > 150 && ((rgb >> 16) & 0xFF) < 100;
    }

    private static BufferedImage decode(byte[] content) throws IOException {
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(content));
        assertNotNull(image);
        return image;
    }

    private static byte[] jpeg(int width, int height) throws IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB), "jpeg", bytes);
        return bytes.toByteArray();
    }

    private static byte[] image(String name) throws IOException {
        try (InputStream in = ImageProcessorTest.class.getResourceAsStream("/images/" + name)) {
            return in.readAllBytes();
        }
    }
}