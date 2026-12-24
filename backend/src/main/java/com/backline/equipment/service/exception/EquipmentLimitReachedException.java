package com.backline.equipment.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class EquipmentLimitReachedException extends ApiException {

    public EquipmentLimitReachedException() {
        super(HttpStatus.CONFLICT, "EQUIPMENT_LIMIT_REACHED", "Equipment limit reached for this account");
    }
}
