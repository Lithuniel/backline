package com.backline.equipment.service;

import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentDetails;
import com.backline.equipment.domain.EquipmentFamily;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.StringInstrumentDetails;
import com.backline.equipment.repository.StringInstrumentDetailsRepository;
import com.backline.equipment.service.exception.InvalidEquipmentDetailsException;
import java.math.BigDecimal;
import java.util.Optional;
import org.springframework.stereotype.Component;

@Component
public class StringFamilyHandler implements EquipmentFamilyHandler {

    private static final BigDecimal MAX_WEIGHT_KG = new BigDecimal("10.00");

    private final StringInstrumentDetailsRepository repository;

    public StringFamilyHandler(StringInstrumentDetailsRepository repository) {
        this.repository = repository;
    }

    @Override
    public boolean supports(EquipmentType type) {
        return type.family() == EquipmentFamily.STRING;
    }

    @Override
    public void validate(EquipmentData data) {
        if (data.stringDetails() == null) {
            throw new InvalidEquipmentDetailsException("String instruments require string details");
        }
        if (data.weightKg() != null && data.weightKg().compareTo(MAX_WEIGHT_KG) > 0) {
            throw new InvalidEquipmentDetailsException("String instruments cannot weigh more than 10 kg");
        }
    }

    @Override
    public EquipmentDetails saveDetails(Equipment equipment, EquipmentData data) {
        StringDetailsData input = data.stringDetails();
        StringInstrumentDetails details = repository
                .findByEquipmentIdAndEquipmentUserId(equipment.getId(), equipment.getUserId())
                .orElseGet(() -> new StringInstrumentDetails(equipment));
        details.setNumberOfStrings(
                input.numberOfStrings() == null ? null : input.numberOfStrings().byteValue());
        details.setHandedness(input.handedness());
        details.setFinishType(input.finishType());
        details.setFinishNotes(input.finishNotes());
        return repository.save(details);
    }

    @Override
    public Optional<EquipmentDetails> findDetails(Equipment equipment) {
        return repository
                .findByEquipmentIdAndEquipmentUserId(equipment.getId(), equipment.getUserId())
                .map(EquipmentDetails.class::cast);
    }

    @Override
    public void deleteDetails(Equipment equipment) {
        repository.deleteByEquipmentIdAndEquipmentUserId(equipment.getId(), equipment.getUserId());
    }
}
