package com.backline.storage;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class StorageKeysTest {

    private static final String UUID_FORMAT = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";

    @Test
    @DisplayName("It builds the key from the area, a prefix and a UUID")
    void testFormat() {
        String key = StorageKeys.newKey("photos");

        assertTrue(key.matches("photos/[0-9a-f]{2}/" + UUID_FORMAT), key);
        String[] parts = key.split("/");
        assertEquals(parts[2].substring(0, 2), parts[1]);
    }

    @Test
    @DisplayName("It never repeats a key")
    void testUnique() {
        assertNotEquals(StorageKeys.newKey("photos"), StorageKeys.newKey("photos"));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"../photos", "Photos", "photos/extra", "photos-1"})
    @DisplayName("It rejects an area outside its format")
    void testInvalidArea(String area) {
        assertThrows(IllegalArgumentException.class, () -> StorageKeys.newKey(area));
    }
}
