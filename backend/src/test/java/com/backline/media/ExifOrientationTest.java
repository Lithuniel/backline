package com.backline.media;

import static org.junit.jupiter.api.Assertions.assertEquals;

import com.backline.media.service.ExifOrientation;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.io.InputStream;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

class ExifOrientationTest {

    private static final int A = 0xFF0000;
    private static final int B = 0x00FF00;
    private static final int C = 0x0000FF;
    private static final int D = 0xFFFF00;
    private static final int E = 0xFF00FF;
    private static final int F = 0x00FFFF;

    @Test
    @DisplayName("It reads the orientation tag")
    void testRead() throws IOException {
        assertEquals(6, ExifOrientation.read(image("rotated-90.jpg")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"tiny.jpg", "tiny.png", "fake.jpg"})
    @DisplayName("It defaults to normal without a tag")
    void testDefault(String name) throws IOException {
        assertEquals(1, ExifOrientation.read(image(name)));
    }

    @ParameterizedTest
    @CsvSource({
        "1, 3, 2, ABC/DEF",
        "2, 3, 2, CBA/FED",
        "3, 3, 2, FED/CBA",
        "4, 3, 2, DEF/ABC",
        "5, 2, 3, AD/BE/CF",
        "6, 2, 3, DA/EB/FC",
        "7, 2, 3, FC/EB/DA",
        "8, 2, 3, CF/BE/AD"
    })
    @DisplayName("It turns the pixels upright")
    void testApply(int orientation, int width, int height, String expected) {
        BufferedImage result = ExifOrientation.apply(source(), orientation);

        assertEquals(width, result.getWidth());
        assertEquals(height, result.getHeight());
        assertEquals(expected, layout(result));
    }

    @Test
    @DisplayName("It ignores an unknown orientation")
    void testUnknown() {
        assertEquals("ABC/DEF", layout(ExifOrientation.apply(source(), 9)));
    }

    private static BufferedImage source() {
        BufferedImage image = new BufferedImage(3, 2, BufferedImage.TYPE_INT_RGB);
        int[] colors = {A, B, C, D, E, F};
        for (int i = 0; i < colors.length; i++) {
            image.setRGB(i % 3, i / 3, colors[i]);
        }
        return image;
    }

    private static String layout(BufferedImage image) {
        StringBuilder text = new StringBuilder();
        for (int y = 0; y < image.getHeight(); y++) {
            if (y > 0) {
                text.append('/');
            }
            for (int x = 0; x < image.getWidth(); x++) {
                text.append(letter(image.getRGB(x, y) & 0xFFFFFF));
            }
        }
        return text.toString();
    }

    private static char letter(int rgb) {
        return switch (rgb) {
            case A -> 'A';
            case B -> 'B';
            case C -> 'C';
            case D -> 'D';
            case E -> 'E';
            case F -> 'F';
            default -> '?';
        };
    }

    private static byte[] image(String name) throws IOException {
        try (InputStream in = ExifOrientationTest.class.getResourceAsStream("/images/" + name)) {
            return in.readAllBytes();
        }
    }
}
