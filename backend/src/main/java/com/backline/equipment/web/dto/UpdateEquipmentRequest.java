package com.backline.equipment.web.dto;

import com.backline.common.money.CurrencyCode;
import com.backline.common.validation.MaxBytes;
import com.backline.common.validation.NotBeforeYear;
import com.backline.common.validation.NotFutureYear;
import com.backline.common.validation.Texts;
import com.backline.equipment.domain.AcquisitionCondition;
import com.backline.equipment.domain.AcquisitionType;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.domain.PhysicalCondition;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;

public record UpdateEquipmentRequest(
        @NotNull Long version,
        @NotNull EquipmentType equipmentType,
        @NotBlank @Size(max = 100) String brand,
        @NotBlank @Size(max = 100) String model,
        @Size(max = 100) String serialNumber,
        @Min(1800) @NotFutureYear Integer manufactureYear,
        @Size(max = 60) String countryOfManufacture,
        @Size(max = 60) String color,
        @MaxBytes(65535) String modifications,
        @MaxBytes(65535) String distinguishingMarks,
        @Positive @Digits(integer = 3, fraction = 2) BigDecimal weightKg,
        AcquisitionType acquisitionType,
        @PastOrPresent @NotBeforeYear(1800) LocalDate acquisitionDate,
        @PositiveOrZero @Digits(integer = 10, fraction = 2) BigDecimal acquisitionValue,
        CurrencyCode acquisitionCurrency,
        AcquisitionCondition acquisitionCondition,
        @Size(max = 60) String invoiceNumber,
        PhysicalCondition physicalCondition,
        @Size(max = 100) String usualLocation,
        Boolean hasCase,
        @Size(max = 255) String caseNotes,
        @MaxBytes(65535) String notes,
        @Valid StringDetailsRequest stringDetails)
        implements EquipmentFields {

    public UpdateEquipmentRequest {
        hasCase = Boolean.TRUE.equals(hasCase);
        brand = Texts.normalize(brand);
        model = Texts.normalize(model);
        serialNumber = Texts.normalize(serialNumber);
        countryOfManufacture = Texts.normalize(countryOfManufacture);
        color = Texts.normalize(color);
        modifications = Texts.normalize(modifications);
        distinguishingMarks = Texts.normalize(distinguishingMarks);
        invoiceNumber = Texts.normalize(invoiceNumber);
        usualLocation = Texts.normalize(usualLocation);
        caseNotes = Texts.normalize(caseNotes);
        notes = Texts.normalize(notes);
    }

    @AssertTrue(message = "case notes require a case")
    public boolean isCaseNotesAllowed() {
        return hasCase || caseNotes == null;
    }
}
