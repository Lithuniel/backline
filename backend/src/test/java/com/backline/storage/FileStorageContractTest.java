package com.backline.storage;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

abstract class FileStorageContractTest {

    private static final byte[] CONTENT = "backline photo bytes".getBytes(StandardCharsets.UTF_8);
    private static final String CONTENT_TYPE = "image/jpeg";

    protected abstract FileStorage storage();

    @Test
    @DisplayName("It returns the same bytes it saved")
    void testSaveAndOpen() throws IOException {
        String key = newKey();

        save(key, CONTENT);

        try (InputStream in = storage().open(key)) {
            assertArrayEquals(CONTENT, in.readAllBytes());
        }
    }

    @Test
    @DisplayName("It knows whether a file exists")
    void testExists() {
        String key = newKey();

        assertFalse(storage().exists(key));
        save(key, CONTENT);
        assertTrue(storage().exists(key));
        storage().delete(key);
        assertFalse(storage().exists(key));
    }

    @Test
    @DisplayName("It deletes the same file twice without error")
    void testDeleteTwice() {
        String key = newKey();
        save(key, CONTENT);

        storage().delete(key);

        assertDoesNotThrow(() -> storage().delete(key));
    }

    @Test
    @DisplayName("It deletes a file that never existed without error")
    void testDeleteMissing() {
        assertDoesNotThrow(() -> storage().delete(newKey()));
    }

    @Test
    @DisplayName("It fails to open a missing file")
    void testOpenMissing() {
        String key = newKey();

        assertThrows(StoredFileNotFoundException.class, () -> storage().open(key));
    }

    @Test
    @DisplayName("It rejects content shorter than its declared size")
    void testSizeMismatch() {
        String key = newKey();
        InputStream content = new ByteArrayInputStream(CONTENT);

        assertThrows(StorageException.class, () -> storage().save(key, content, CONTENT_TYPE, CONTENT.length + 1L));
        assertFalse(storage().exists(key));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "../outside", "photos/../../outside", "/absolute", "photos\\..\\outside", "Photos/A"})
    @DisplayName("It rejects keys outside its own format")
    void testInvalidKeys(String key) {
        InputStream content = new ByteArrayInputStream(CONTENT);

        assertThrows(IllegalArgumentException.class, () -> storage().save(key, content, CONTENT_TYPE, CONTENT.length));
        assertThrows(IllegalArgumentException.class, () -> storage().open(key));
        assertThrows(IllegalArgumentException.class, () -> storage().delete(key));
        assertThrows(IllegalArgumentException.class, () -> storage().exists(key));
    }

    protected final String newKey() {
        return "contract/" + UUID.randomUUID();
    }

    protected final void save(String key, byte[] bytes) {
        storage().save(key, new ByteArrayInputStream(bytes), CONTENT_TYPE, bytes.length);
    }
}
