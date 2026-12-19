package com.backline.equipment.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.MapsId;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "string_instrument_details")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class StringInstrumentDetails implements EquipmentDetails {

    @Id
    @Setter(AccessLevel.NONE)
    private UUID equipmentId;

    @MapsId
    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "equipment_id")
    @Setter(AccessLevel.NONE)
    private Equipment equipment;

    private Byte numberOfStrings;

    @Enumerated(EnumType.STRING)
    @Column(length = 10)
    private Handedness handedness;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private FinishType finishType;

    @Column(length = 255)
    private String finishNotes;

    public StringInstrumentDetails(Equipment equipment) {
        this.equipment = equipment;
    }
}
