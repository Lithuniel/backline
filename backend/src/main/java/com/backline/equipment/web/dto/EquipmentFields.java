package com.backline.equipment.web.dto;

import com.backline.common.money.CurrencyCode;
import com.backline.equipment.domain.AcquisitionCondition;
import com.backline.equipment.domain.AcquisitionType;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.PhysicalCondition;
import java.math.BigDecimal;
import java.time.LocalDate;

public interface EquipmentFields {

    EquipmentType equipmentType();

    String brand();

    String model();

    String serialNumber();

    Integer manufactureYear();

    String countryOfManufacture();

    String color();

    String modifications();

    String distinguishingMarks();

    BigDecimal weightKg();

    AcquisitionType acquisitionType();

    LocalDate acquisitionDate();

    BigDecimal acquisitionValue();

    CurrencyCode acquisitionCurrency();

    AcquisitionCondition acquisitionCondition();

    String invoiceNumber();

    PhysicalCondition physicalCondition();

    String usualLocation();

    Boolean hasCase();

    String caseNotes();

    String notes();

    StringDetailsRequest stringDetails();
}
