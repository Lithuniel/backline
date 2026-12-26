package com.backline.demo;

import com.backline.equipment.service.EquipmentData;
import java.util.List;

record DemoInstrument(EquipmentData equipment, List<DemoPhoto> photos) {

    record DemoPhoto(String file, String caption) {}

    String key() {
        return equipment.brand() + " " + equipment.model();
    }
}
