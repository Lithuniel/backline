package com.backline.equipment.service;

import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentDetails;
import java.util.List;

public record EquipmentResult(Equipment equipment, EquipmentDetails details, List<Warning> warnings) {

    public enum Warning {
        DUPLICATE_SERIAL_NUMBER,
        MANUFACTURE_AFTER_ACQUISITION
    }

    public EquipmentResult {
        warnings = List.copyOf(warnings);
    }
}
