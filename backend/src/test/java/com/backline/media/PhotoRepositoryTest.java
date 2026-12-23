package com.backline.media;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.media.domain.Photo;
import com.backline.media.repository.PhotoCover;
import com.backline.media.repository.PhotoRepository;
import com.backline.support.AbstractMySqlIntegrationTest;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class PhotoRepositoryTest extends AbstractMySqlIntegrationTest {

    private static final UUID OWNER_ID = UUID.fromString("00000000-0000-7000-8000-0000000009d1");
    private static final UUID STRANGER_ID = UUID.fromString("00000000-0000-7000-8000-0000000009d2");
    private static final UUID EQUIPMENT_ID = UUID.fromString("00000000-0000-7000-8000-0000000009e1");

    @Autowired
    private PhotoRepository photos;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private JdbcTemplate jdbc;

    @BeforeEach
    void createEquipment() {
        createUser(OWNER_ID, "photo-repo-owner@backline.test");
        createUser(STRANGER_ID, "photo-repo-stranger@backline.test");
        jdbc.update("""
                INSERT IGNORE INTO equipment (id, user_id, equipment_type, brand, model,
                                              ownership_status, version, created_at, updated_at)
                VALUES (UUID_TO_BIN(?), UUID_TO_BIN(?), 'BASS_GUITAR', 'Fender', 'Jazz Bass',
                        'OWNED', 0, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
                """, EQUIPMENT_ID.toString(), OWNER_ID.toString());
    }

    @Test
    @DisplayName("It saves a photo and reads it back")
    void testSaveAndRead() {
        Photo saved = photos.save(photo("photos/aa/key-1", 0));
        saved.setCaption("Headstock");
        reload();

        List<Photo> found = photos.findAllByEquipmentIdAndUserId(EQUIPMENT_ID, OWNER_ID);

        assertEquals(1, found.size());
        Photo photo = found.get(0);
        assertNotNull(photo.getId());
        assertNotNull(photo.getCreatedAt());
        assertEquals("front.jpg", photo.getOriginalFilename());
        assertEquals("image/jpeg", photo.getContentType());
        assertEquals(2048, photo.getSizeBytes());
        assertEquals("photos/aa/key-1", photo.getStorageKey());
        assertEquals("photos/aa/key-1-thumb", photo.getThumbnailKey());
        assertEquals("Headstock", photo.getCaption());
    }

    @Test
    @DisplayName("It lists the photos in their order")
    void testOrder() {
        photos.save(photo("photos/aa/key-3", 2));
        photos.save(photo("photos/aa/key-1", 0));
        photos.save(photo("photos/aa/key-2", 1));
        reload();

        List<String> keys = photos.findAllByEquipmentIdAndUserId(EQUIPMENT_ID, OWNER_ID).stream()
                .map(Photo::getStorageKey)
                .toList();

        assertEquals(List.of("photos/aa/key-1", "photos/aa/key-2", "photos/aa/key-3"), keys);
    }

    @Test
    @DisplayName("It counts the photos of an equipment")
    void testCount() {
        photos.save(photo("photos/aa/key-1", 0));
        photos.save(photo("photos/aa/key-2", 1));
        reload();

        assertEquals(2, photos.countByEquipmentIdAndUserId(EQUIPMENT_ID, OWNER_ID));
    }

    @Test
    @DisplayName("It hides the photos from another user")
    void testOtherOwner() {
        photos.save(photo("photos/aa/key-1", 0));
        reload();

        assertTrue(
                photos.findAllByEquipmentIdAndUserId(EQUIPMENT_ID, STRANGER_ID).isEmpty());
        assertEquals(0, photos.countByEquipmentIdAndUserId(EQUIPMENT_ID, STRANGER_ID));
    }

    @Test
    @DisplayName("It finds one photo only through its owner and equipment")
    void testFindOne() {
        Photo saved = photos.save(photo("photos/aa/key-1", 0));
        reload();

        assertTrue(photos.findByIdAndEquipmentIdAndUserId(saved.getId(), EQUIPMENT_ID, OWNER_ID)
                .isPresent());
        assertTrue(photos.findByIdAndEquipmentIdAndUserId(saved.getId(), EQUIPMENT_ID, STRANGER_ID)
                .isEmpty());
        assertTrue(photos.findByIdAndEquipmentIdAndUserId(saved.getId(), UUID.randomUUID(), OWNER_ID)
                .isEmpty());
    }

    @Test
    @DisplayName("It returns the highest position or nothing")
    void testMaxSortOrder() {
        assertEquals(Optional.empty(), photos.findMaxSortOrderByEquipmentIdAndUserId(EQUIPMENT_ID, OWNER_ID));

        photos.save(photo("photos/aa/key-1", 0));
        photos.save(photo("photos/aa/key-2", 4));
        reload();

        assertEquals(Optional.of(4), photos.findMaxSortOrderByEquipmentIdAndUserId(EQUIPMENT_ID, OWNER_ID));
        assertEquals(Optional.empty(), photos.findMaxSortOrderByEquipmentIdAndUserId(EQUIPMENT_ID, STRANGER_ID));
    }

    @Test
    @DisplayName("It deletes a photo only for its owner")
    void testDelete() {
        Photo saved = photos.save(photo("photos/aa/key-1", 0));
        reload();

        assertEquals(0, photos.deleteByIdAndEquipmentIdAndUserId(saved.getId(), EQUIPMENT_ID, STRANGER_ID));
        assertEquals(1, photos.deleteByIdAndEquipmentIdAndUserId(saved.getId(), EQUIPMENT_ID, OWNER_ID));
        reload();
        assertEquals(0, photos.countByEquipmentIdAndUserId(EQUIPMENT_ID, OWNER_ID));
    }

    @Test
    @DisplayName("It lists the covers in photo order for the owner only")
    void testCovers() {
        photos.save(photo("photos/aa/key-2", 1));
        Photo first = photos.save(photo("photos/aa/key-1", 0));
        reload();

        List<PhotoCover> covers = photos.findCoversByEquipmentIdInAndUserId(List.of(EQUIPMENT_ID), OWNER_ID);

        assertEquals(2, covers.size());
        assertEquals(new PhotoCover(EQUIPMENT_ID, first.getId()), covers.get(0));
        assertTrue(photos.findCoversByEquipmentIdInAndUserId(List.of(EQUIPMENT_ID), STRANGER_ID)
                .isEmpty());
    }

    private Photo photo(String key, int sortOrder) {
        return new Photo(EQUIPMENT_ID, "front.jpg", "image/jpeg", 2048, key, key + "-thumb", sortOrder);
    }

    private void reload() {
        entityManager.flush();
        entityManager.clear();
    }

    private void createUser(UUID id, String email) {
        jdbc.update("""
                INSERT IGNORE INTO app_user (id, email, password_hash, display_name, created_at, updated_at)
                VALUES (UUID_TO_BIN(?), ?, 'hash', 'User', UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
                """, id.toString(), email);
    }
}
