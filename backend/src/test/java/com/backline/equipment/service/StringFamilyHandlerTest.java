package com.backline.equipment.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.FinishType;
import com.backline.equipment.domain.Handedness;
import com.backline.equipment.domain.StringInstrumentDetails;
import com.backline.equipment.repository.StringInstrumentDetailsRepository;
import com.backline.equipment.service.exception.InvalidEquipmentDetailsException;
import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class StringFamilyHandlerTest {

    private static final StringDetailsData DETAILS =
            new StringDetailsData(6, Handedness.LEFT, FinishType.NITROCELLULOSE, "Relic");

    @Mock
    private StringInstrumentDetailsRepository repository;

    @InjectMocks
    private StringFamilyHandler handler;

    @ParameterizedTest
    @EnumSource(
            value = EquipmentType.class,
            names = {"ELECTRIC_GUITAR", "ACOUSTIC_GUITAR", "CLASSICAL_GUITAR", "BASS_GUITAR"})
    @DisplayName("It supports every string instrument type")
    void testSupports(EquipmentType type) {
        assertTrue(handler.supports(type));
    }

    @Test
    @DisplayName("It requires string details")
    void testMissingDetails() {
        InvalidEquipmentDetailsException exception =
                assertThrows(InvalidEquipmentDetailsException.class, () -> handler.validate(data(null, null)));

        assertEquals("INVALID_EQUIPMENT_DETAILS", exception.getCode());
    }

    @Test
    @DisplayName("It accepts empty string details")
    void testEmptyDetails() {
        StringDetailsData empty = new StringDetailsData(null, null, null, null);

        assertDoesNotThrow(() -> handler.validate(data(null, empty)));
    }

    @ParameterizedTest
    @ValueSource(strings = {"0.01", "10.00"})
    @DisplayName("It accepts weights up to ten kilos")
    void testWeightLimit(String weight) {
        assertDoesNotThrow(() -> handler.validate(data(new BigDecimal(weight), DETAILS)));
    }

    @Test
    @DisplayName("It rejects weights over ten kilos")
    void testTooHeavy() {
        InvalidEquipmentDetailsException exception = assertThrows(
                InvalidEquipmentDetailsException.class, () -> handler.validate(data(new BigDecimal("10.01"), DETAILS)));

        assertEquals("INVALID_EQUIPMENT_DETAILS", exception.getCode());
    }

    @Test
    @DisplayName("It creates the details")
    void testCreateDetails() {
        Equipment guitar = guitar();
        when(repository.findByEquipmentIdAndEquipmentUserId(any(), any())).thenReturn(Optional.empty());
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        StringInstrumentDetails saved = (StringInstrumentDetails) handler.saveDetails(guitar, data(null, DETAILS));

        assertSame(guitar, saved.getEquipment());
        assertEquals((byte) 6, saved.getNumberOfStrings());
        assertEquals(Handedness.LEFT, saved.getHandedness());
        assertEquals(FinishType.NITROCELLULOSE, saved.getFinishType());
        assertEquals("Relic", saved.getFinishNotes());
    }

    @Test
    @DisplayName("It updates existing details")
    void testUpdateDetails() {
        Equipment guitar = guitar();
        StringInstrumentDetails existing = new StringInstrumentDetails(guitar);
        existing.setNumberOfStrings((byte) 12);
        when(repository.findByEquipmentIdAndEquipmentUserId(any(), any())).thenReturn(Optional.of(existing));
        when(repository.save(any())).thenAnswer(invocation -> invocation.getArgument(0));

        StringInstrumentDetails saved = (StringInstrumentDetails) handler.saveDetails(guitar, data(null, DETAILS));

        assertSame(existing, saved);
        assertEquals((byte) 6, saved.getNumberOfStrings());
        assertEquals("Relic", saved.getFinishNotes());
    }

    @Test
    @DisplayName("It finds the details")
    void testFindDetails() {
        Equipment guitar = guitar();
        StringInstrumentDetails existing = new StringInstrumentDetails(guitar);
        when(repository.findByEquipmentIdAndEquipmentUserId(any(), any())).thenReturn(Optional.of(existing));

        assertEquals(Optional.of(existing), handler.findDetails(guitar));
    }

    @Test
    @DisplayName("It deletes the owner's details")
    void testDeleteDetails() {
        Equipment guitar = guitar();

        handler.deleteDetails(guitar);

        verify(repository).deleteByEquipmentIdAndEquipmentUserId(guitar.getId(), guitar.getUserId());
    }

    private static Equipment guitar() {
        return new Equipment(UUID.randomUUID(), EquipmentType.ELECTRIC_GUITAR, "Fender", "Stratocaster");
    }

    private static EquipmentData data(BigDecimal weightKg, StringDetailsData details) {
        return new EquipmentData(
                EquipmentType.ELECTRIC_GUITAR,
                "Fender",
                "Stratocaster",
                null,
                null,
                null,
                null,
                null,
                null,
                weightKg,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                null,
                false,
                null,
                null,
                details);
    }
}
