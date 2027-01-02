package com.backline.equipment.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.backline.common.error.VersionConflictException;
import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentDetails;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.OwnershipStatus;
import com.backline.equipment.repository.EquipmentRepository;
import com.backline.equipment.service.exception.EquipmentLimitReachedException;
import com.backline.equipment.service.exception.EquipmentNotFoundException;
import com.backline.equipment.service.exception.InvalidEquipmentDetailsException;
import com.backline.equipment.service.exception.InvalidStatusTransitionException;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;

@ExtendWith(MockitoExtension.class)
class EquipmentServiceTest {

    private static final UUID USER = UUID.randomUUID();
    private static final UUID ID = UUID.randomUUID();
    private static final int LIMIT = 3;
    private static final PageRequest PAGE = PageRequest.of(0, 20);
    private static final Instant NOW = Instant.parse("2026-06-15T10:00:00Z");
    private static final Clock CLOCK = Clock.fixed(NOW, ZoneOffset.UTC);

    @Mock
    private EquipmentRepository repository;

    @Mock
    private ApplicationEventPublisher events;

    private FakeHandler guitars;
    private EquipmentService service;

    @BeforeEach
    void setUp() {
        guitars = spy(new FakeHandler(Set.of(EquipmentType.ELECTRIC_GUITAR)));
        FakeHandler basses = new FakeHandler(Set.of(EquipmentType.BASS_GUITAR));
        service = new EquipmentService(
                repository, List.of(guitars, basses), events, CLOCK, new EquipmentProperties(LIMIT));
    }

    @Test
    @DisplayName("It lets the family handler reject the details")
    void testFamilyRejectsDetails() {
        guitars.rejectDetails = true;

        assertThrows(
                InvalidEquipmentDetailsException.class,
                () -> service.create(USER, data(EquipmentType.ELECTRIC_GUITAR)));

        verify(repository, never()).save(any());
    }

    @Test
    @DisplayName("It rejects new equipment over the limit of the account")
    void testLimitReached() {
        when(repository.countByUserId(USER)).thenReturn((long) LIMIT);

        assertThrows(
                EquipmentLimitReachedException.class, () -> service.create(USER, data(EquipmentType.ELECTRIC_GUITAR)));

        verify(repository, never()).save(any());
    }

    @Test
    @DisplayName("It rejects a change to another family")
    void testFamilyChange() {
        when(repository.findByIdAndUserId(ID, USER)).thenReturn(Optional.of(guitar()));

        assertThrows(
                InvalidEquipmentDetailsException.class,
                () -> service.update(USER, ID, 0, data(EquipmentType.BASS_GUITAR)));

        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("It rejects an outdated version")
    void testVersionConflict() {
        when(repository.findByIdAndUserId(ID, USER)).thenReturn(Optional.of(guitar()));

        assertThrows(
                VersionConflictException.class, () -> service.update(USER, ID, 3, data(EquipmentType.ELECTRIC_GUITAR)));

        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("It marks the equipment as updated")
    void testUpdateTouches() {
        Equipment guitar = guitar();
        when(repository.findByIdAndUserId(ID, USER)).thenReturn(Optional.of(guitar));
        when(repository.saveAndFlush(guitar)).thenReturn(guitar);

        service.update(USER, ID, 0, data(EquipmentType.ELECTRIC_GUITAR));

        assertEquals(NOW, guitar.getUpdatedAt());
    }

    @Test
    @DisplayName("It rejects a forbidden status change")
    void testForbiddenStatus() {
        Equipment guitar = guitar();
        when(repository.findByIdAndUserId(ID, USER)).thenReturn(Optional.of(guitar));

        assertThrows(
                InvalidStatusTransitionException.class, () -> service.changeStatus(USER, ID, 0, OwnershipStatus.SOLD));

        assertEquals(OwnershipStatus.OWNED, guitar.getOwnershipStatus());
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("It announces, then deletes details and equipment")
    void testDeleteOrder() {
        Equipment guitar = guitar();
        when(repository.findByIdAndUserIdForUpdate(ID, USER)).thenReturn(Optional.of(guitar));

        service.delete(USER, ID);

        InOrder order = inOrder(events, guitars, repository);
        order.verify(events).publishEvent(new EquipmentDeleting(ID, USER));
        order.verify(guitars).deleteDetails(guitar);
        order.verify(repository).deleteByIdAndUserId(ID, USER);
    }

    @Test
    @DisplayName("It does not publish anything for a missing equipment")
    void testDeleteMissing() {
        when(repository.findByIdAndUserIdForUpdate(ID, USER)).thenReturn(Optional.empty());

        assertThrows(EquipmentNotFoundException.class, () -> service.delete(USER, ID));

        verifyNoInteractions(events);
        verify(guitars, never()).deleteDetails(any());
        verify(repository, never()).deleteByIdAndUserId(any(), any());
    }

    @Test
    @DisplayName("It escapes wildcards in the search text")
    void testSearchEscaped() {
        service.list(USER, null, null, " 100%_! ", PAGE);

        verify(repository).findPageByUserId(USER, null, null, "%100!%!_!!%", PAGE);
    }

    @Test
    @DisplayName("It searches in lower case")
    void testSearchLowerCase() {
        service.list(USER, null, null, "Jazz", PAGE);

        verify(repository).findPageByUserId(USER, null, null, "%jazz%", PAGE);
    }

    @Test
    @DisplayName("It ignores a blank search text")
    void testBlankSearch() {
        service.list(USER, null, null, "   ", PAGE);

        verify(repository).findPageByUserId(USER, null, null, null, PAGE);
    }

    private static Equipment guitar() {
        return new Equipment(USER, EquipmentType.ELECTRIC_GUITAR, "Fender", "Stratocaster");
    }

    private static EquipmentData data(EquipmentType type) {
        return new EquipmentData(
                type,
                "Fender",
                "Stratocaster",
                null,
                null,
                null,
                null,
                null,
                null,
                null,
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
                new StringDetailsData(null, null, null, null));
    }

    private static class FakeHandler implements EquipmentFamilyHandler {

        private final Set<EquipmentType> types;
        private boolean rejectDetails;

        private FakeHandler(Set<EquipmentType> types) {
            this.types = types;
        }

        @Override
        public boolean supports(EquipmentType type) {
            return types.contains(type);
        }

        @Override
        public void validate(EquipmentData data) {
            if (rejectDetails) {
                throw new InvalidEquipmentDetailsException("Details not allowed for this family");
            }
        }

        @Override
        public EquipmentDetails saveDetails(Equipment equipment, EquipmentData data) {
            return null;
        }

        @Override
        public Optional<EquipmentDetails> findDetails(Equipment equipment) {
            return Optional.empty();
        }

        @Override
        public void deleteDetails(Equipment equipment) {
            // the fake keeps no details
        }
    }
}
