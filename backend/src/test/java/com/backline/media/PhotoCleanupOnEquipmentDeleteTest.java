package com.backline.media;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.doThrow;

import com.backline.equipment.service.EquipmentService;
import com.backline.storage.FileStorage;
import com.backline.storage.StorageException;
import com.backline.storage.StorageKeys;
import com.backline.support.AbstractMySqlIntegrationTest;
import java.io.ByteArrayInputStream;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.support.TransactionTemplate;

@ExtendWith(OutputCaptureExtension.class)
class PhotoCleanupOnEquipmentDeleteTest extends AbstractMySqlIntegrationTest {

    private static final byte[] CONTENT = {1, 2, 3, 4};

    @Autowired
    private EquipmentService equipmentService;

    @MockitoSpyBean
    private FileStorage storage;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private TransactionTemplate transaction;

    private UUID ownerId;
    private UUID equipmentId;
    private String originalKey;
    private String thumbnailKey;

    @BeforeEach
    void createEquipmentWithPhoto() {
        ownerId = UUID.randomUUID();
        equipmentId = UUID.randomUUID();
        originalKey = StorageKeys.newKey("photos");
        thumbnailKey = StorageKeys.newKey("photos");
        jdbc.update("""
                INSERT INTO app_user (id, email, password_hash, display_name, created_at, updated_at)
                VALUES (UUID_TO_BIN(?), ?, 'hash', 'Owner', UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
                """, ownerId.toString(), ownerId + "@backline.test");
        jdbc.update("""
                INSERT INTO equipment (id, user_id, equipment_type, brand, model,
                                       ownership_status, version, created_at, updated_at)
                VALUES (UUID_TO_BIN(?), UUID_TO_BIN(?), 'ELECTRIC_GUITAR', 'Gibson', 'SG',
                        'OWNED', 0, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
                """, equipmentId.toString(), ownerId.toString());
        storeFile(originalKey);
        storeFile(thumbnailKey);
        jdbc.update(
                """
                INSERT INTO photo (id, equipment_id, original_filename, content_type, size_bytes,
                                   storage_key, thumbnail_key, sort_order, created_at)
                VALUES (UUID_TO_BIN(?), UUID_TO_BIN(?), 'body.jpg', 'image/jpeg', ?, ?, ?, 0, UTC_TIMESTAMP(6))
                """, UUID.randomUUID().toString(), equipmentId.toString(), CONTENT.length, originalKey, thumbnailKey);
    }

    @Test
    @DisplayName("It deletes the photo rows and files after the commit")
    void testDeletesAfterCommit() {
        equipmentService.delete(ownerId, equipmentId);

        assertEquals(0, photoRows());
        assertFalse(storage.exists(originalKey));
        assertFalse(storage.exists(thumbnailKey));
    }

    @Test
    @DisplayName("It keeps the files when the transaction rolls back")
    void testKeepsFilesOnRollback() {
        transaction.executeWithoutResult(status -> {
            equipmentService.delete(ownerId, equipmentId);
            status.setRollbackOnly();
        });

        assertEquals(1, photoRows());
        assertTrue(storage.exists(originalKey));
        assertTrue(storage.exists(thumbnailKey));
    }

    @Test
    @DisplayName("It logs a file it cannot delete and keeps the deletion")
    void testLogsStorageFailure(CapturedOutput output) {
        doThrow(new StorageException("disk failure")).when(storage).delete(originalKey);

        assertDoesNotThrow(() -> equipmentService.delete(ownerId, equipmentId));

        assertEquals(0, photoRows());
        assertTrue(storage.exists(originalKey));
        assertFalse(storage.exists(thumbnailKey));
        assertTrue(output.getAll().contains("Could not delete stored file " + originalKey));
    }

        @Test
    @DisplayName("It keeps cleaning when a stored key is rejected")
    void testRejectedKey(CapturedOutput output) {
        doThrow(new IllegalArgumentException("Invalid storage key"))
                .when(storage)
                .delete(originalKey);

        assertDoesNotThrow(() -> equipmentService.delete(ownerId, equipmentId));

        assertFalse(storage.exists(thumbnailKey));
        assertTrue(output.getAll().contains("Could not delete stored file " + originalKey));
    }

    private void storeFile(String key) {
        storage.save(key, new ByteArrayInputStream(CONTENT), "image/jpeg", CONTENT.length);
    }

    private Integer photoRows() {
        return jdbc.queryForObject(
                "SELECT COUNT(*) FROM photo WHERE equipment_id = UUID_TO_BIN(?)",
                Integer.class,
                equipmentId.toString());
    }
}
