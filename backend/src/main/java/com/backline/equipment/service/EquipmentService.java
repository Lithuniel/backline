package com.backline.equipment.service;

import com.backline.common.error.VersionConflictException;
import com.backline.common.persistence.LikePatterns;
import com.backline.equipment.domain.Acquisition;
import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentDetails;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.OwnershipStatus;
import com.backline.equipment.domain.OwnershipTransitions;
import com.backline.equipment.repository.EquipmentRepository;
import com.backline.equipment.service.EquipmentResult.Warning;
import com.backline.equipment.service.exception.EquipmentLimitReachedException;
import com.backline.equipment.service.exception.EquipmentNotFoundException;
import com.backline.equipment.service.exception.InvalidEquipmentDetailsException;
import com.backline.equipment.service.exception.InvalidStatusTransitionException;
import java.time.Clock;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EquipmentService {

    private final EquipmentRepository equipment;
    private final List<EquipmentFamilyHandler> handlers;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final EquipmentProperties properties;

    public EquipmentService(
            EquipmentRepository equipment,
            List<EquipmentFamilyHandler> handlers,
            ApplicationEventPublisher events,
            Clock clock,
            EquipmentProperties properties) {
        this.equipment = equipment;
        this.handlers = handlers;
        this.events = events;
        this.clock = clock;
        this.properties = properties;
    }

    @Transactional
    public EquipmentResult create(UUID userId, EquipmentData data) {
        EquipmentFamilyHandler handler = handlerFor(data.equipmentType());
        handler.validate(data);
        if (equipment.countByUserId(userId) >= properties.maxPerUser()) {
            throw new EquipmentLimitReachedException();
        }
        List<Warning> warnings = warnings(userId, data, null);
        Equipment item = new Equipment(userId, data.equipmentType(), data.brand(), data.model());
        apply(item, data);
        Equipment saved = equipment.save(item);
        return new EquipmentResult(saved, handler.saveDetails(saved, data), warnings);
    }

    @Transactional(readOnly = true)
    public EquipmentResult get(UUID userId, UUID id) {
        Equipment item = load(userId, id);
        return new EquipmentResult(item, details(item), List.of());
    }

    @Transactional(readOnly = true)
    public Page<Equipment> list(
            UUID userId, EquipmentType type, OwnershipStatus status, String text, Pageable pageable) {
        return equipment.findPageByUserId(userId, type, status, LikePatterns.contains(text), pageable);
    }

    @Transactional
    public EquipmentResult update(UUID userId, UUID id, long version, EquipmentData data) {
        Equipment item = load(userId, id);
        checkVersion(item, version);
        EquipmentFamilyHandler handler = handlerFor(data.equipmentType());
        if (handler != handlerFor(item.getEquipmentType())) {
            throw new InvalidEquipmentDetailsException("Equipment family cannot change");
        }
        handler.validate(data);
        List<Warning> warnings = warnings(userId, data, id);
        item.setEquipmentType(data.equipmentType());
        item.setBrand(data.brand());
        item.setModel(data.model());
        apply(item, data);
        item.markUpdated(clock.instant());
        EquipmentDetails details = handler.saveDetails(item, data);
        Equipment saved = equipment.saveAndFlush(item);
        return new EquipmentResult(saved, details, warnings);
    }

    @Transactional
    public EquipmentResult changeStatus(UUID userId, UUID id, long version, OwnershipStatus status) {
        Equipment item = load(userId, id);
        checkVersion(item, version);
        if (!OwnershipTransitions.isManualChangeAllowed(item.getOwnershipStatus(), status)) {
            throw new InvalidStatusTransitionException();
        }
        item.changeStatusManually(status);
        Equipment saved = equipment.saveAndFlush(item);
        return new EquipmentResult(saved, details(saved), List.of());
    }

    @Transactional
    public void delete(UUID userId, UUID id) {
        Equipment item = loadForUpdate(userId, id);
        events.publishEvent(new EquipmentDeleting(id, userId));
        handlerFor(item.getEquipmentType()).deleteDetails(item);
        equipment.deleteByIdAndUserId(id, userId);
    }

    @Transactional(readOnly = true)
    public List<Acquisition> ownedAcquisitions(UUID userId) {
        return equipment.findAcquisitionsByUserId(userId, OwnershipStatus.OWNED);
    }

    @Transactional(readOnly = true)
    public void requireOwned(UUID userId, UUID id) {
        if (!equipment.existsByIdAndUserId(id, userId)) {
            throw new EquipmentNotFoundException();
        }
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void lockOwned(UUID userId, UUID id) {
        loadForUpdate(userId, id);
    }

    private Equipment load(UUID userId, UUID id) {
        return equipment.findByIdAndUserId(id, userId).orElseThrow(EquipmentNotFoundException::new);
    }

    private Equipment loadForUpdate(UUID userId, UUID id) {
        return equipment.findByIdAndUserIdForUpdate(id, userId).orElseThrow(EquipmentNotFoundException::new);
    }

    private EquipmentDetails details(Equipment item) {
        return handlerFor(item.getEquipmentType()).findDetails(item).orElse(null);
    }

    private EquipmentFamilyHandler handlerFor(EquipmentType type) {
        return handlers.stream()
                .filter(handler -> handler.supports(type))
                .findFirst()
                .orElseThrow(() -> new IllegalStateException("No family handler for " + type));
    }

    private static void checkVersion(Equipment item, long version) {
        if (item.getVersion() != version) {
            throw new VersionConflictException();
        }
    }

    private List<Warning> warnings(UUID userId, EquipmentData data, UUID currentId) {
        List<Warning> warnings = new ArrayList<>();
        if (data.serialNumber() != null && isDuplicate(userId, data, currentId)) {
            warnings.add(Warning.DUPLICATE_SERIAL_NUMBER);
        }
        if (data.manufactureYear() != null
                && data.acquisitionDate() != null
                && data.manufactureYear() > data.acquisitionDate().getYear()) {
            warnings.add(Warning.MANUFACTURE_AFTER_ACQUISITION);
        }
        return warnings;
    }

    private boolean isDuplicate(UUID userId, EquipmentData data, UUID currentId) {
        if (currentId == null) {
            return equipment.existsByUserIdAndBrandAndSerialNumber(userId, data.brand(), data.serialNumber());
        }
        return equipment.existsByUserIdAndBrandAndSerialNumberAndIdNot(
                userId, data.brand(), data.serialNumber(), currentId);
    }

    private static void apply(Equipment item, EquipmentData data) {
        item.setSerialNumber(data.serialNumber());
        item.setManufactureYear(
                data.manufactureYear() == null ? null : data.manufactureYear().shortValue());
        item.setCountryOfManufacture(data.countryOfManufacture());
        item.setColor(data.color());
        item.setModifications(data.modifications());
        item.setDistinguishingMarks(data.distinguishingMarks());
        item.setWeightKg(data.weightKg());
        item.setAcquisitionType(data.acquisitionType());
        item.setAcquisitionDate(data.acquisitionDate());
        item.setAcquisitionValue(data.acquisitionValue());
        if (data.acquisitionCurrency() != null) {
            item.setAcquisitionCurrency(data.acquisitionCurrency());
        }
        item.setAcquisitionCondition(data.acquisitionCondition());
        item.setInvoiceNumber(data.invoiceNumber());
        item.setPhysicalCondition(data.physicalCondition());
        item.setUsualLocation(data.usualLocation());
        item.updateCase(data.hasCase(), data.caseNotes());
        item.setNotes(data.notes());
    }
}
