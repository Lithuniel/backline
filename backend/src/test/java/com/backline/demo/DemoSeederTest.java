package com.backline.demo;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.account.service.DemoAccountService;
import com.backline.account.service.exception.DemoNotAvailableException;
import com.backline.demo.DemoInstrument.DemoPhoto;
import com.backline.equipment.domain.Equipment;
import com.backline.equipment.service.EquipmentService;
import com.backline.media.domain.Photo;
import com.backline.media.service.PhotoService;
import com.backline.support.AbstractMySqlIntegrationTest;
import jakarta.persistence.EntityManager;
import java.io.IOException;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

@TestPropertySource(properties = "backline.demo.enabled=true")
@Transactional
class DemoSeederTest extends AbstractMySqlIntegrationTest {

    private final DemoContent content = new ContentWithPhotos("images/tiny.jpg");

    @Autowired
    private DemoAccountService accounts;

    @Autowired
    private EquipmentService equipment;

    @Autowired
    private PhotoService photos;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private EntityManager entityManager;

    private DemoSeeder seeder;
    private UUID userId;

    @DynamicPropertySource
    static void useOwnDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> "jdbc:tc:mysql:8.4:///demo?TC_DAEMON=true");
    }

    @BeforeEach
    void setUp() throws IOException {
        userId = accounts.ensureAccount();
        seeded().forEach(item -> equipment.delete(userId, item.getId()));
        seeder = new DemoSeeder(accounts, equipment, photos, content);
        seeder.seed();
    }

    @Test
    @DisplayName("It creates every instrument with its photos, in the order of the file")
    void testSeed() throws IOException {
        List<DemoInstrument> expected = content.instruments();
        List<Equipment> seeded = seeded();

        assertEquals(
                expected.stream().map(DemoInstrument::key).toList(),
                seeded.stream()
                        .map(item -> item.getBrand() + " " + item.getModel())
                        .toList());
        for (int index = 0; index < expected.size(); index++) {
            assertEquals(
                    expected.get(index).photos().size(),
                    photosOf(seeded.get(index)).size());
        }
    }

    @Test
    @DisplayName("It does not duplicate anything on the second start")
    void testSecondStart() throws IOException {
        List<UUID> before = seeded().stream().map(Equipment::getId).toList();
        long photosBefore = countPhotos();

        seeder.seed();

        assertEquals(before, seeded().stream().map(Equipment::getId).toList());
        assertEquals(photosBefore, countPhotos());
    }

    @Test
    @DisplayName("It completes what an interrupted start left missing")
    void testResume() throws IOException {
        List<Equipment> before = seeded();
        long photosBefore = countPhotos();
        Equipment withoutPhoto = before.getFirst();
        photos.delete(
                userId, withoutPhoto.getId(), photosOf(withoutPhoto).getLast().getId());
        equipment.delete(userId, before.getLast().getId());

        seeder.seed();

        assertEquals(before.size(), seeded().size());
        assertEquals(photosBefore, countPhotos());
    }

    @Test
    @DisplayName("It replaces the old data when the content changes")
    void testChangedContent() throws IOException {
        List<UUID> before = seeded().stream().map(Equipment::getId).toList();
        DemoContent changed = new ContentWithPhotos("images/tiny.png");

        new DemoSeeder(accounts, equipment, photos, changed).seed();

        List<Equipment> after = seeded();
        assertEquals(before.size(), after.size());
        assertTrue(after.stream().map(Equipment::getId).noneMatch(before::contains));
        assertEquals("image/png", photosOf(after.getFirst()).getFirst().getContentType());
    }

    @Test
    @DisplayName("It removes instruments that are no longer in the content")
    void testRemovedInstrument() throws IOException {
        DemoContent shorter = new ContentWithPhotos("images/tiny.jpg") {
            @Override
            List<DemoInstrument> instruments() throws IOException {
                return super.instruments().subList(0, 2);
            }
        };

        new DemoSeeder(accounts, equipment, photos, shorter).seed();

        assertEquals(2, seeded().size());
    }

    @Test
    @DisplayName("It refuses to use an account with an equivalent email")
    void testEquivalentEmail() {
        jdbc.update("UPDATE app_user SET email = 'dem\u00f3@backline.invalid' WHERE email = 'demo@backline.invalid'");

        entityManager.clear();

        assertThrows(IllegalStateException.class, () -> accounts.ensureAccount());
        assertThrows(DemoNotAvailableException.class, () -> accounts.startSession());
        assertDoesNotThrow(() -> seeder.run(null));
    }

    private static class ContentWithPhotos extends DemoContent {

        private final String image;

        ContentWithPhotos(String image) {
            this.image = image;
        }

        @Override
        List<DemoInstrument> instruments() throws IOException {
            return super.instruments().stream()
                    .map(item -> new DemoInstrument(
                            item.equipment(),
                            List.of(new DemoPhoto("front.jpg", "Front"), new DemoPhoto("back.jpg", null))))
                    .toList();
        }

        @Override
        byte[] photo(String file) throws IOException {
            return new ClassPathResource(image).getContentAsByteArray();
        }
    }

    private List<Equipment> seeded() {
        return equipment
                .list(
                        userId,
                        null,
                        null,
                        null,
                        Pageable.unpaged(Sort.by("createdAt").descending()))
                .getContent();
    }

    private List<Photo> photosOf(Equipment item) {
        return photos.list(userId, item.getId());
    }

    private long countPhotos() {
        return seeded().stream().mapToLong(item -> photosOf(item).size()).sum();
    }
}
