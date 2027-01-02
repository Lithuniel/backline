package com.backline.equipment.service;

import com.backline.common.money.CurrencyCode;
import com.backline.equipment.domain.AcquisitionCondition;
import com.backline.equipment.domain.AcquisitionType;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.PhysicalCondition;
import java.math.BigDecimal;
import java.time.LocalDate;

public record EquipmentData(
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
        String notes,
        StringDetailsData stringDetails) {}
