package com.backline.equipment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.account.domain.AppUser;
import com.backline.account.repository.AppUserRepository;
import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.FinishType;
import com.backline.equipment.domain.Handedness;
import com.backline.equipment.domain.OwnershipStatus;
import com.backline.equipment.domain.StringInstrumentDetails;
import com.backline.equipment.repository.EquipmentRepository;
import com.backline.equipment.repository.StringInstrumentDetailsRepository;
import com.backline.support.AbstractMySqlIntegrationTest;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.math.BigDecimal;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class EquipmentRepositoryTest extends AbstractMySqlIntegrationTest {

    @Autowired
    private AppUserRepository users;

    @Autowired
    private EquipmentRepository equipment;

    @Autowired
    private StringInstrumentDetailsRepository details;

    @PersistenceContext
    private EntityManager entityManager;

    @Test
    @DisplayName("It saves and reads a guitar with its string details")
    void testSaveAndRead() {
        UUID owner = user("guitar-owner@backline.test");
        Equipment guitar = new Equipment(owner, EquipmentType.ELECTRIC_GUITAR, "Fender", "Stratocaster");
        guitar.setSerialNumber("US12345678");
        guitar.setWeightKg(new BigDecimal("3.60"));
        guitar.setHasCase(true);
        guitar.setCaseNotes("Tweed hard case");
        Equipment saved = equipment.save(guitar);
        StringInstrumentDetails strings = new StringInstrumentDetails(saved);
        strings.setNumberOfStrings((byte) 6);
        strings.setHandedness(Handedness.RIGHT);
        strings.setFinishType(FinishType.NITROCELLULOSE);
        details.save(strings);
        entityManager.flush();
        entityManager.clear();

        Equipment read = equipment.findByIdAndUserId(saved.getId(), owner).orElseThrow();
        StringInstrumentDetails readDetails = details.findByEquipmentIdAndEquipmentUserId(saved.getId(), owner)
                .orElseThrow();

        assertEquals("US12345678", read.getSerialNumber());
        assertEquals(new BigDecimal("3.60"), read.getWeightKg());
        assertEquals("Tweed hard case", read.getCaseNotes());
        assertEquals(OwnershipStatus.OWNED, read.getOwnershipStatus());
        assertEquals(0L, read.getVersion());
        assertNotNull(read.getCreatedAt());
        assertEquals(Byte.valueOf((byte) 6), readDetails.getNumberOfStrings());
        assertEquals(FinishType.NITROCELLULOSE, readDetails.getFinishType());
    }

    @Test
    @DisplayName("It hides the equipment of another user")
    void testOtherUser() {
        UUID owner = user("isolation-owner@backline.test");
        UUID stranger = user("isolation-stranger@backline.test");
        Equipment saved = equipment.save(new Equipment(owner, EquipmentType.BASS_GUITAR, "Fender", "Jazz Bass"));

        assertTrue(equipment.findByIdAndUserId(saved.getId(), stranger).isEmpty());
        assertTrue(details.findByEquipmentIdAndEquipmentUserId(saved.getId(), stranger).isEmpty());
    }

    private UUID user(String email) {
        return users.saveAndFlush(new AppUser(email, "hash", "Test User")).getId();
    }
}