package com.backline.equipment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.account.domain.AppUser;
import com.backline.account.repository.AppUserRepository;
import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.OwnershipStatus;
import com.backline.equipment.domain.StringInstrumentDetails;
import com.backline.equipment.repository.EquipmentRepository;
import com.backline.equipment.repository.KnownBrandRepository;
import com.backline.equipment.repository.StringInstrumentDetailsRepository;
import com.backline.support.AbstractMySqlIntegrationTest;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class EquipmentQueryTest extends AbstractMySqlIntegrationTest {

    private static final PageRequest FIRST_PAGE = PageRequest.of(0, 20, Sort.by("brand", "model"));
    private static final String O_WITH_DIAERESIS = "" + (char) 0x00F6;

    @Autowired
    private AppUserRepository users;

    @Autowired
    private EquipmentRepository equipment;

    @Autowired
    private StringInstrumentDetailsRepository details;

    @Autowired
    private KnownBrandRepository knownBrands;

    @PersistenceContext
    private EntityManager entityManager;

    private UUID owner;
    private UUID stranger;
    private Equipment strat;

    @BeforeEach
    void setUp() {
        owner = user("query-owner@backline.test");
        stranger = user("query-stranger@backline.test");
        strat = save(owner, EquipmentType.ELECTRIC_GUITAR, "Fender", "Stratocaster", "US123");
        save(owner, EquipmentType.BASS_GUITAR, "Fender", "Jazz Bass", null);
        save(owner, EquipmentType.ACOUSTIC_GUITAR, "Martin", "D-28", null);
        save(stranger, EquipmentType.ELECTRIC_GUITAR, "Fender", "Telecaster", "US123");
        save(stranger, EquipmentType.ELECTRIC_GUITAR, "Gibson", "Les Paul", null);
    }

    @Test
    @DisplayName("It lists only the owner's equipment")
    void testOnlyOwner() {
        Page<Equipment> page = equipment.findPageByUserId(owner, null, null, null, FIRST_PAGE);

        assertEquals(List.of("Jazz Bass", "Stratocaster", "D-28"), models(page));
    }

    @Test
    @DisplayName("It filters by type")
    void testFilterByType() {
        Page<Equipment> page = equipment.findPageByUserId(owner, EquipmentType.BASS_GUITAR, null, null, FIRST_PAGE);

        assertEquals(List.of("Jazz Bass"), models(page));
    }

    @Test
    @DisplayName("It filters by status")
    void testFilterByStatus() {
        strat.changeStatusManually(OwnershipStatus.STOLEN);

        Page<Equipment> stolen = equipment.findPageByUserId(owner, null, OwnershipStatus.STOLEN, null, FIRST_PAGE);
        Page<Equipment> owned = equipment.findPageByUserId(owner, null, OwnershipStatus.OWNED, null, FIRST_PAGE);

        assertEquals(List.of("Stratocaster"), models(stolen));
        assertEquals(List.of("Jazz Bass", "D-28"), models(owned));
    }

    @Test
    @DisplayName("It searches brand and model")
    void testSearch() {
        assertEquals(List.of("Jazz Bass"), models(equipment.findPageByUserId(owner, null, null, "%jazz%", FIRST_PAGE)));
        assertEquals(
                List.of("Jazz Bass", "Stratocaster"),
                models(equipment.findPageByUserId(owner, null, null, "%fender%", FIRST_PAGE)));
    }

    @Test
    @DisplayName("It searches wildcards literally when escaped")
    void testEscapedWildcard() {
        save(owner, EquipmentType.ELECTRIC_GUITAR, "Custom", "100% Maple", null);
        save(owner, EquipmentType.ELECTRIC_GUITAR, "Custom", "1000 Maple", null);

        Page<Equipment> page = equipment.findPageByUserId(owner, null, null, "%100!%%", FIRST_PAGE);

        assertEquals(List.of("100% Maple"), models(page));
    }

    @Test
    @DisplayName("It paginates")
    void testPaging() {
        Page<Equipment> page =
                equipment.findPageByUserId(owner, null, null, null, PageRequest.of(1, 2, Sort.by("brand", "model")));

        assertEquals(List.of("D-28"), models(page));
        assertEquals(3, page.getTotalElements());
        assertEquals(2, page.getTotalPages());
    }

    @Test
    @DisplayName("It detects a repeated brand and serial of the same user")
    void testDuplicateSerial() {
        assertTrue(equipment.existsByUserIdAndBrandAndSerialNumber(owner, "FENDER", "US123"));
        assertFalse(equipment.existsByUserIdAndBrandAndSerialNumber(owner, "Gibson", "US123"));
        assertFalse(equipment.existsByUserIdAndBrandAndSerialNumberAndIdNot(owner, "Fender", "US123", strat.getId()));
    }

    @Test
    @DisplayName("It suggests the owner's own brands")
    void testUserBrands() {
        assertEquals(List.of("Fender"), equipment.findBrandsByUserId(owner, "f%"));
        assertEquals(List.of(), equipment.findBrandsByUserId(owner, "gib%"));
    }

    @Test
    @DisplayName("It suggests known brands ignoring case and accents")
    void testKnownBrands() {
        assertTrue(knownBrands.findNamesLike("fen%").contains("Fender"));
        assertTrue(knownBrands.findNamesLike("hof%").contains("H" + O_WITH_DIAERESIS + "fner"));
    }

    @Test
    @DisplayName("It deletes only the owner's equipment and its details")
    void testDelete() {
        details.save(new StringInstrumentDetails(strat));
        entityManager.flush();
        entityManager.clear();

        assertEquals(0, equipment.deleteByIdAndUserId(strat.getId(), stranger));
        assertEquals(1, equipment.deleteByIdAndUserId(strat.getId(), owner));
        entityManager.flush();

        assertTrue(equipment.findByIdAndUserId(strat.getId(), owner).isEmpty());
        assertEquals(
                0L,
                ((Number) entityManager
                                .createNativeQuery("SELECT COUNT(*) FROM string_instrument_details")
                                .getSingleResult())
                        .longValue());
    }

    private UUID user(String email) {
        return users.saveAndFlush(new AppUser(email, "hash", "Test User")).getId();
    }

    private Equipment save(UUID userId, EquipmentType type, String brand, String model, String serialNumber) {
        Equipment item = new Equipment(userId, type, brand, model);
        item.setSerialNumber(serialNumber);
        return equipment.save(item);
    }

    private static List<String> models(Page<Equipment> page) {
        return page.getContent().stream().map(Equipment::getModel).toList();
    }
}
