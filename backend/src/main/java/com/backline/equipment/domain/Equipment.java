package com.backline.equipment.domain;

import com.backline.common.money.CurrencyCode;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.UuidGenerator;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

@Entity
@Table(name = "equipment")
@EntityListeners(AuditingEntityListener.class)
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Equipment {

    @Id
    @GeneratedValue
    @UuidGenerator(style = UuidGenerator.Style.VERSION_7)
    @Setter(AccessLevel.NONE)
    private UUID id;

    @Column(nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private UUID userId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private EquipmentType equipmentType;

    @Column(nullable = false, length = 100)
    private String brand;

    @Column(nullable = false, length = 100)
    private String model;

    @Column(length = 100)
    private String serialNumber;

    private Short manufactureYear;

    @Column(length = 60)
    private String countryOfManufacture;

    @Column(length = 60)
    private String color;

    @Column(columnDefinition = "text")
    private String modifications;

    @Column(columnDefinition = "text")
    private String distinguishingMarks;

    @Column(precision = 5, scale = 2)
    private BigDecimal weightKg;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private AcquisitionType acquisitionType;

    private LocalDate acquisitionDate;

    @Column(precision = 12, scale = 2)
    private BigDecimal acquisitionValue;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 3)
    private CurrencyCode acquisitionCurrency = CurrencyCode.EUR;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private AcquisitionCondition acquisitionCondition;

    @Column(length = 60)
    private String invoiceNumber;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private PhysicalCondition physicalCondition;

    @Column(length = 100)
    private String usualLocation;

    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private boolean hasCase;

    @Column(length = 255)
    @Setter(AccessLevel.NONE)
    private String caseNotes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Setter(AccessLevel.NONE)
    private OwnershipStatus ownershipStatus = OwnershipStatus.OWNED;

    @Column(columnDefinition = "text")
    private String notes;

    @Version
    @Setter(AccessLevel.NONE)
    private long version;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant createdAt;

    @LastModifiedDate
    @Column(nullable = false)
    @Setter(AccessLevel.NONE)
    private Instant updatedAt;

    public Equipment(UUID userId, EquipmentType equipmentType, String brand, String model) {
        this.userId = userId;
        this.equipmentType = equipmentType;
        this.brand = brand;
        this.model = model;
    }

    public void updateCase(boolean hasCase, String caseNotes) {
        if (!hasCase && caseNotes != null) {
            throw new IllegalArgumentException("Case notes require a case");
        }
        this.hasCase = hasCase;
        this.caseNotes = caseNotes;
    }

    public void markUpdated(Instant now) {
        this.updatedAt = now;
    }

    public void changeStatusManually(OwnershipStatus newStatus) {
        if (!OwnershipTransitions.isManualChangeAllowed(ownershipStatus, newStatus)) {
            throw new IllegalStateException("Manual status change not allowed");
        }
        this.ownershipStatus = newStatus;
    }
}
