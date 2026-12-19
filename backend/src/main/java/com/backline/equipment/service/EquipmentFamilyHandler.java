package com.backline.equipment.service;

import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentDetails;
import com.backline.equipment.domain.EquipmentType;
import java.util.Optional;

public interface EquipmentFamilyHandler {

    boolean supports(EquipmentType type);

    void validate(EquipmentData data);

    EquipmentDetails saveDetails(Equipment equipment, EquipmentData data);

    Optional<EquipmentDetails> findDetails(Equipment equipment);

    void deleteDetails(Equipment equipment);
}
