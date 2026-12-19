package com.backline.equipment.domain;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

class EquipmentTypeTest {

    @ParameterizedTest
    @EnumSource(
            value = EquipmentType.class,
            names = {"ELECTRIC_GUITAR", "ACOUSTIC_GUITAR", "CLASSICAL_GUITAR", "BASS_GUITAR"})
    @DisplayName("It puts guitars and basses in the string family")
    void testStringFamily(EquipmentType type) {
        assertEquals(EquipmentFamily.STRING, type.family());
    }

    @ParameterizedTest
    @EnumSource(EquipmentType.class)
    @DisplayName("It gives every type a family")
    void testEveryTypeHasFamily(EquipmentType type) {
        assertNotNull(type.family());
    }
}
