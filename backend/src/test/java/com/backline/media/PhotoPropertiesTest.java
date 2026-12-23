package com.backline.media;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.backline.media.service.PhotoProperties;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class PhotoPropertiesTest {

    @Test
    @DisplayName("It accepts the default values")
    void testDefaults() {
        assertDoesNotThrow(() -> new PhotoProperties(15, 10_485_760L, 30_000_000L, 2560, 400, 0.9f));
    }

    @ParameterizedTest
    @CsvSource({
        "0, 10485760, 30000000, 2560, 400, 0.9",
        "15, 0, 30000000, 2560, 400, 0.9",
        "15, 10485761, 30000000, 2560, 400, 0.9",
        "15, 10485760, 0, 2560, 400, 0.9",
        "15, 10485760, 30000000, 2560, 0, 0.9",
        "15, 10485760, 30000000, 300, 400, 0.9",
        "15, 10485760, 30000000, 2560, 400, 0",
        "15, 10485760, 30000000, 2560, 400, 1.1"
    })
    @DisplayName("It fails at startup with an invalid value")
    void testInvalid(
            int maxPerEquipment,
            long maxSizeBytes,
            long maxPixels,
            int fullSize,
            int thumbnailSize,
            float jpegQuality) {
        assertThrows(
                IllegalArgumentException.class,
                () -> new PhotoProperties(
                        maxPerEquipment, maxSizeBytes, maxPixels, fullSize, thumbnailSize, jpegQuality));
    }
}
