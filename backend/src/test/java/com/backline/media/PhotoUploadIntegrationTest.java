package com.backline.media;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doCallRealMethod;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import com.backline.equipment.service.EquipmentService;
import com.backline.media.domain.Photo;
import com.backline.media.service.PhotoService;
import com.backline.media.service.exception.PhotoLimitReachedException;
import com.backline.storage.FileStorage;
import com.backline.storage.StorageException;
import com.backline.storage.StorageKeys;
import com.backline.support.AbstractMySqlIntegrationTest;
import com.drew.imaging.ImageMetadataReader;
import com.drew.metadata.Metadata;
import com.drew.metadata.exif.GpsDirectory;
import java.io.IOException;
import java.io.InputStream;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.support.TransactionTemplate;

class PhotoUploadIntegrationTest extends AbstractMySqlIntegrationTest {

    private static final int LIMIT = 15;

    @Autowired
    private PhotoService photoService;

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

    @BeforeEach
    void createEquipment() {
        ownerId = UUID.randomUUID();
        equipmentId = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO app_user (id, email, password_hash, display_name, created_at, updated_at)
                VALUES (UUID_TO_BIN(?), ?, 'hash', 'Owner', UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
                """, ownerId.toString(), ownerId + "@backline.test");
        jdbc.update("""
                INSERT INTO equipment (id, user_id, equipment_type, brand, model,
                                       ownership_status, version, created_at, updated_at)
                VALUES (UUID_TO_BIN(?), UUID_TO_BIN(?), 'ELECTRIC_GUITAR', 'Fender', 'Telecaster',
                        'OWNED', 0, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
                """, equipmentId.toString(), ownerId.toString());
    }

    @Test
    @DisplayName("It keeps both files when the upload commits")
    void testKeepsFilesOnCommit() throws IOException {
        photoService.upload(ownerId, equipmentId, "tele.jpg", image("tiny.jpg"));

        List<String> keys = savedKeys();
        assertTrue(storage.exists(keys.get(0)));
        assertTrue(storage.exists(keys.get(1)));
        assertEquals(1, photoRows());
    }

    @Test
    @DisplayName("It deletes both files when the upload rolls back")
    void testDeletesFilesOnRollback() throws IOException {
        byte[] content = image("tiny.jpg");

        transaction.executeWithoutResult(status -> {
            photoService.upload(ownerId, equipmentId, "tele.jpg", content);
            status.setRollbackOnly();
        });

        List<String> keys = savedKeys();
        assertFalse(storage.exists(keys.get(0)));
        assertFalse(storage.exists(keys.get(1)));
        assertEquals(0, photoRows());
    }

    @Test
    @DisplayName("It deletes the full image when the thumbnail fails")
    void testDeletesPartialUpload() throws IOException {
        byte[] content = image("tiny.jpg");
        doCallRealMethod()
                .doThrow(new StorageException("disk full"))
                .when(storage)
                .save(anyString(), any(), anyString(), anyLong());

        assertThrows(StorageException.class, () -> photoService.upload(ownerId, equipmentId, "tele.jpg", content));

        assertFalse(storage.exists(savedKeys().get(0)));
        assertEquals(0, photoRows());
    }

    @Test
    @DisplayName("It deletes both files after the photo is deleted")
    void testDeletesFilesOnPhotoDelete() throws IOException {
        Photo photo = photoService.upload(ownerId, equipmentId, "tele.jpg", image("tiny.jpg"));

        photoService.delete(ownerId, equipmentId, photo.getId());

        assertFalse(storage.exists(photo.getStorageKey()));
        assertFalse(storage.exists(photo.getThumbnailKey()));
        assertEquals(0, photoRows());
    }

    @Test
    @DisplayName("It stores the photo without its gps location")
    void testStoresWithoutGps() throws Exception {
        Photo photo = photoService.upload(ownerId, equipmentId, "tele.jpg", image("with-gps.jpg"));

        try (InputStream stored = storage.open(photo.getStorageKey())) {
            Metadata metadata = ImageMetadataReader.readMetadata(stored);
            assertNull(metadata.getFirstDirectoryOfType(GpsDirectory.class));
        }
    }

    @Test
    @DisplayName("It never exceeds the photo limit with concurrent uploads")
    void testConcurrentLimit() throws Exception {
        for (int i = 0; i < LIMIT - 1; i++) {
            insertPhoto(i);
        }
        byte[] content = image("tiny.jpg");
        CountDownLatch start = new CountDownLatch(1);
        Callable<Boolean> upload = () -> {
            start.await();
            try {
                photoService.upload(ownerId, equipmentId, "tele.jpg", content);
                return true;
            } catch (PhotoLimitReachedException e) {
                return false;
            }
        };

        List<Boolean> results = new ArrayList<>();
        try (ExecutorService executor = Executors.newFixedThreadPool(2)) {
            Future<Boolean> first = executor.submit(upload);
            Future<Boolean> second = executor.submit(upload);
            start.countDown();
            results.add(result(first));
            results.add(result(second));
        }

        assertEquals(1, results.stream().filter(Boolean::booleanValue).count());
        assertEquals(LIMIT, photoRows());
    }

    @Test
    @DisplayName("It leaves no files when the equipment is deleted during an upload")
    void testDeleteDuringUpload() throws Exception {
        byte[] content = image("tiny.jpg");
        CountDownLatch saving = new CountDownLatch(1);
        CountDownLatch resume = new CountDownLatch(1);
        doAnswer(call -> {
                    saving.countDown();
                    resume.await(30, TimeUnit.SECONDS);
                    return call.callRealMethod();
                })
                .doCallRealMethod()
                .when(storage)
                .save(anyString(), any(), anyString(), anyLong());

        try (ExecutorService executor = Executors.newFixedThreadPool(2)) {
            Future<Photo> upload =
                    executor.submit(() -> photoService.upload(ownerId, equipmentId, "tele.jpg", content));
            assertTrue(saving.await(30, TimeUnit.SECONDS));
            Future<?> deletion = executor.submit(() -> equipmentService.delete(ownerId, equipmentId));
            assertThrows(TimeoutException.class, () -> deletion.get(1, TimeUnit.SECONDS));
            resume.countDown();
            upload.get(30, TimeUnit.SECONDS);
            deletion.get(30, TimeUnit.SECONDS);
        }

        List<String> keys = savedKeys();
        assertEquals(0, photoRows());
        assertFalse(storage.exists(keys.get(0)));
        assertFalse(storage.exists(keys.get(1)));
    }

    private void insertPhoto(int sortOrder) {
        jdbc.update(
                """
                INSERT INTO photo (id, equipment_id, original_filename, content_type, size_bytes,
                                   storage_key, thumbnail_key, sort_order, created_at)
                VALUES (UUID_TO_BIN(?), UUID_TO_BIN(?), 'body.jpg', 'image/jpeg', 1, ?, ?, ?, UTC_TIMESTAMP(6))
                """,
                UUID.randomUUID().toString(),
                equipmentId.toString(),
                StorageKeys.newKey("photos"),
                StorageKeys.newKey("photos"),
                sortOrder);
    }

    private List<String> savedKeys() {
        ArgumentCaptor<String> keys = ArgumentCaptor.forClass(String.class);
        verify(storage, times(2)).save(keys.capture(), any(), anyString(), anyLong());
        return keys.getAllValues();
    }

    private Integer photoRows() {
        return jdbc.queryForObject(
                "SELECT COUNT(*) FROM photo WHERE equipment_id = UUID_TO_BIN(?)",
                Integer.class,
                equipmentId.toString());
    }

    private static Boolean result(Future<Boolean> future)
            throws InterruptedException, ExecutionException, TimeoutException {
        return future.get(30, TimeUnit.SECONDS);
    }

    private static byte[] image(String name) throws IOException {
        try (InputStream in = PhotoUploadIntegrationTest.class.getResourceAsStream("/images/" + name)) {
            return in.readAllBytes();
        }
    }
}
