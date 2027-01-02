package com.backline.equipment.web.dto;

import com.backline.common.money.CurrencyCode;
import com.backline.equipment.domain.AcquisitionCondition;
import com.backline.equipment.domain.AcquisitionType;
import com.backline.equipment.domain.Equipment;
import com.backline.equipment.domain.EquipmentDetails;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.OwnershipStatus;
import com.backline.equipment.domain.PhysicalCondition;
import com.backline.equipment.domain.StringInstrumentDetails;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record EquipmentResponse(
        UUID id,
        EquipmentType equipmentType,
        String brand,
        String model,
        String serialNumber,
        Integer manufactureYear,
        String countryOfManufacture,
        String color,
        String modifications,
        String distinguishingMarks,
        BigDecimal weightKg,
        AcquisitionType acquisitionType,
        LocalDate acquisitionDate,
        BigDecimal acquisitionValue,
        CurrencyCode acquisitionCurrency,
        AcquisitionCondition acquisitionCondition,
        String invoiceNumber,
        PhysicalCondition physicalCondition,
        String usualLocation,
        boolean hasCase,
        String caseNotes,
        OwnershipStatus ownershipStatus,
        String notes,
        long version,
        Instant createdAt,
        Instant updatedAt,
        StringDetailsResponse stringDetails,
        List<String> warnings) {

    public static EquipmentResponse from(Equipment equipment, EquipmentDetails details, List<String> warnings) {
        return new EquipmentResponse(
                equipment.getId(),
                equipment.getEquipmentType(),
                equipment.getBrand(),
                equipment.getModel(),
                equipment.getSerialNumber(),
                equipment.getManufactureYear() == null
                        ? null
                        : equipment.getManufactureYear().intValue(),
                equipment.getCountryOfManufacture(),
                equipment.getColor(),
                equipment.getModifications(),
                equipment.getDistinguishingMarks(),
                equipment.getWeightKg(),
                equipment.getAcquisitionType(),
                equipment.getAcquisitionDate(),
                equipment.getAcquisitionValue(),
                equipment.getAcquisitionCurrency(),
                equipment.getAcquisitionCondition(),
                equipment.getInvoiceNumber(),
                equipment.getPhysicalCondition(),
                equipment.getUsualLocation(),
                equipment.isHasCase(),
                equipment.getCaseNotes(),
                equipment.getOwnershipStatus(),
                equipment.getNotes(),
                equipment.getVersion(),
                equipment.getCreatedAt(),
                equipment.getUpdatedAt(),
                stringDetails(details),
                List.copyOf(warnings));
    }

    private static StringDetailsResponse stringDetails(EquipmentDetails details) {
        return details instanceof StringInstrumentDetails strings ? StringDetailsResponse.from(strings) : null;
    }
}
