package com.backline.equipment.domain;

public enum EquipmentType {
    ELECTRIC_GUITAR(EquipmentFamily.STRING),
    ACOUSTIC_GUITAR(EquipmentFamily.STRING),
    CLASSICAL_GUITAR(EquipmentFamily.STRING),
    BASS_GUITAR(EquipmentFamily.STRING);

    private final EquipmentFamily family;

    EquipmentType(EquipmentFamily family) {
        this.family = family;
    }

    public EquipmentFamily family() {
        return family;
    }
}
