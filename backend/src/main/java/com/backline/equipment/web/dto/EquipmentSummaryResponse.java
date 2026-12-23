package com.backline.equipment.web.dto;

import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.OwnershipStatus;
import java.time.Instant;
import java.util.UUID;

public record EquipmentSummaryResponse(
        UUID id,
        EquipmentType equipmentType,
        String brand,
        String model,
        Integer manufactureYear,
        OwnershipStatus ownershipStatus,
        Instant createdAt,
        UUID coverPhotoId) {

    public static EquipmentSummaryResponse from(Equipment equipment, UUID coverPhotoId) {
        return new EquipmentSummaryResponse(
                equipment.getId(),
                equipment.getEquipmentType(),
                equipment.getBrand(),
                equipment.getModel(),
                equipment.getManufactureYear() == null
                        ? null
                        : equipment.getManufactureYear().intValue(),
                equipment.getOwnershipStatus(),
                equipment.getCreatedAt(),
                coverPhotoId);
    }
}
