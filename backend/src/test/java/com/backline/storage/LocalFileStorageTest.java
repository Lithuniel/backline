package com.backline.storage;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class LocalFileStorageTest extends FileStorageContractTest {

    @TempDir
    private Path baseDir;

    private LocalFileStorage storage;

    @BeforeEach
    void setUp() {
        storage = new LocalFileStorage(new StorageProperties(baseDir.toString()));
    }

    @Override
    protected FileStorage storage() {
        return storage;
    }

    @Test
    @DisplayName("It keeps each file under its key inside the base directory")
    void testLayout() {
        String key = newKey();

        save(key, new byte[] {1, 2, 3});

        assertTrue(Files.isRegularFile(baseDir.resolve(key)));
    }

    @Test
    @DisplayName("It leaves nothing behind when the content fails halfway")
    void testFailedWrite() throws IOException {
        String key = newKey();
        InputStream broken = new InputStream() {
            private int sent;

            @Override
            public int read() throws IOException {
                if (sent++ < 10) {
                    return 'x';
                }
                throw new IOException("connection lost");
            }
        };

        assertThrows(StorageException.class, () -> storage.save(key, broken, "image/jpeg", 100));

        assertFalse(storage.exists(key));
        assertEquals(List.of(), filesUnder(baseDir));
    }

    @Test
    @DisplayName("It requires a base directory")
    void testMissingBasePath() {
        assertThrows(IllegalArgumentException.class, () -> new StorageProperties(" "));
    }

    private static List<Path> filesUnder(Path dir) throws IOException {
        try (Stream<Path> paths = Files.walk(dir)) {
            return paths.filter(Files::isRegularFile).toList();
        }
    }
}
