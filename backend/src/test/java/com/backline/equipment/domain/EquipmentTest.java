package com.backline.equipment.domain;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class EquipmentTest {

    @Test
    @DisplayName("It stores case notes with a case")
    void testCaseWithNotes() {
        Equipment guitar = guitar();

        guitar.updateCase(true, "Tweed hard case");

        assertTrue(guitar.isHasCase());
        assertEquals("Tweed hard case", guitar.getCaseNotes());
    }

    @Test
    @DisplayName("It rejects case notes without a case")
    void testNotesWithoutCase() {
        Equipment guitar = guitar();
        guitar.updateCase(true, "Tweed hard case");

        assertThrows(IllegalArgumentException.class, () -> guitar.updateCase(false, "Gig bag"));

        assertTrue(guitar.isHasCase());
        assertEquals("Tweed hard case", guitar.getCaseNotes());
    }

    @Test
    @DisplayName("It removes the case and its notes")
    void testRemoveCase() {
        Equipment guitar = guitar();
        guitar.updateCase(true, "Tweed hard case");

        guitar.updateCase(false, null);

        assertFalse(guitar.isHasCase());
        assertNull(guitar.getCaseNotes());
    }

    @Test
    @DisplayName("It changes the status manually when allowed")
    void testManualStatusChange() {
        Equipment guitar = guitar();

        guitar.changeStatusManually(OwnershipStatus.STOLEN);

        assertEquals(OwnershipStatus.STOLEN, guitar.getOwnershipStatus());
    }

    @Test
    @DisplayName("It rejects a forbidden manual status change")
    void testForbiddenStatusChange() {
        Equipment guitar = guitar();

        assertThrows(IllegalStateException.class, () -> guitar.changeStatusManually(OwnershipStatus.SOLD));

        assertEquals(OwnershipStatus.OWNED, guitar.getOwnershipStatus());
    }

    private Equipment guitar() {
        return new Equipment(UUID.randomUUID(), EquipmentType.ELECTRIC_GUITAR, "Fender", "Stratocaster");
    }
}
