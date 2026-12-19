package com.backline.equipment.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class InvalidEquipmentDetailsException extends ApiException {

    public InvalidEquipmentDetailsException(String message) {
        super(HttpStatus.BAD_REQUEST, "INVALID_EQUIPMENT_DETAILS", message);
    }
}
