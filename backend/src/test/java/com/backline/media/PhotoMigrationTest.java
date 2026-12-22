package com.backline.media;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.support.AbstractMySqlIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class PhotoMigrationTest extends AbstractMySqlIntegrationTest {

    private static final String OWNER_ID = "00000000-0000-7000-8000-0000000009a1";
    private static final String EQUIPMENT_ID = "00000000-0000-7000-8000-0000000009b1";
    private static final long TEN_MB = 10L * 1024 * 1024;

    private static final String INSERT_PHOTO = """
            INSERT INTO photo (id, equipment_id, original_filename, content_type, size_bytes,
                               storage_key, thumbnail_key, sort_order, created_at)
            VALUES (UUID_TO_BIN(?), UUID_TO_BIN(?), 'front.jpg', ?, ?, ?, ?, ?, UTC_TIMESTAMP(6))
            """;

    @Autowired
    private JdbcTemplate jdbc;

    @BeforeEach
    void createEquipment() {
        jdbc.update("""
                INSERT IGNORE INTO app_user (id, email, password_hash, display_name, created_at, updated_at)
                VALUES (UUID_TO_BIN(?), 'photo-owner@backline.test', 'hash', 'Owner',
                        UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
                """, OWNER_ID);
        jdbc.update("""
                INSERT IGNORE INTO equipment (id, user_id, equipment_type, brand, model,
                                              ownership_status, version, created_at, updated_at)
                VALUES (UUID_TO_BIN(?), UUID_TO_BIN(?), 'ELECTRIC_GUITAR', 'Gibson', 'Les Paul',
                        'OWNED', 0, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
                """, EQUIPMENT_ID, OWNER_ID);
    }

    @Test
    @DisplayName("It accepts a valid photo")
    void testValidPhoto() {
        assertEquals(1, insertPhoto("00000000-0000-7000-8000-0000000009c1", "image/jpeg", TEN_MB, "k1", 0));
    }

    @Test
    @DisplayName("It deletes the photos with their equipment")
    void testCascade() {
        insertPhoto("00000000-0000-7000-8000-0000000009c2", "image/png", 2048, "k2", 0);

        jdbc.update("DELETE FROM equipment WHERE id = UUID_TO_BIN(?)", EQUIPMENT_ID);

        assertEquals(
                0,
                jdbc.queryForObject(
                        "SELECT COUNT(*) FROM photo WHERE equipment_id = UUID_TO_BIN(?)", Integer.class, EQUIPMENT_ID));
    }

    @Test
    @DisplayName("It rejects a photo of an unknown equipment")
    void testUnknownEquipment() {
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbc.update(
                        INSERT_PHOTO,
                        "00000000-0000-7000-8000-0000000009c3",
                        "00000000-0000-7000-8000-0000000009ff",
                        "image/jpeg",
                        2048,
                        "k3",
                        "k3-thumb",
                        0));
    }

    @Test
    @DisplayName("It rejects a format other than JPEG or PNG")
    void testContentTypeCheck() {
        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> insertPhoto("00000000-0000-7000-8000-0000000009c4", "image/webp", 2048, "k4", 0));

        assertTrue(error.getMessage().contains("ck_photo_content_type"));
    }

    @Test
    @DisplayName("It rejects an empty file")
    void testZeroSize() {
        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> insertPhoto("00000000-0000-7000-8000-0000000009c5", "image/jpeg", 0, "k5", 0));

        assertTrue(error.getMessage().contains("ck_photo_size_bytes"));
    }

    @Test
    @DisplayName("It rejects a file over ten megabytes")
    void testTooBig() {
        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> insertPhoto("00000000-0000-7000-8000-0000000009c6", "image/jpeg", TEN_MB + 1, "k6", 0));

        assertTrue(error.getMessage().contains("ck_photo_size_bytes"));
    }

    @Test
    @DisplayName("It rejects a negative position")
    void testSortOrderCheck() {
        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> insertPhoto("00000000-0000-7000-8000-0000000009c7", "image/jpeg", 2048, "k7", -1));

        assertTrue(error.getMessage().contains("ck_photo_sort_order"));
    }

    @Test
    @DisplayName("It rejects a repeated storage key")
    void testStorageKeyUnique() {
        insertPhoto("00000000-0000-7000-8000-0000000009c8", "image/jpeg", 2048, "same-key", 0);

        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> insertPhoto("00000000-0000-7000-8000-0000000009c9", "image/jpeg", 2048, "same-key", 1));

        assertTrue(error.getMessage().contains("ux_photo_storage_key"));
    }

    @Test
    @DisplayName("It allows two photos in the same position")
    void testSortOrderNotUnique() {
        insertPhoto("00000000-0000-7000-8000-0000000009ca", "image/jpeg", 2048, "k10", 0);

        assertEquals(1, insertPhoto("00000000-0000-7000-8000-0000000009cb", "image/jpeg", 2048, "k11", 0));
    }

    @Test
    @DisplayName("It indexes the photos by equipment and position")
    void testSortIndex() {
        assertEquals(2, jdbc.queryForObject("""
                SELECT COUNT(*) FROM information_schema.statistics
                WHERE table_schema = DATABASE() AND table_name = 'photo'
                  AND index_name = 'ix_photo_equipment_sort' AND non_unique = 1
                """, Integer.class));
    }

    private int insertPhoto(String id, String contentType, long size, String key, int sortOrder) {
        return jdbc.update(INSERT_PHOTO, id, EQUIPMENT_ID, contentType, size, key, key + "-thumb", sortOrder);
    }
}
