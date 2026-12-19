package com.backline.equipment.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class EquipmentNotFoundException extends ApiException {

    public EquipmentNotFoundException() {
        super(HttpStatus.NOT_FOUND, "EQUIPMENT_NOT_FOUND", "Equipment not found");
    }
}
