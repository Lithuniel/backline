package com.backline.equipment.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class InvalidStatusTransitionException extends ApiException {

    public InvalidStatusTransitionException() {
        super(HttpStatus.BAD_REQUEST, "INVALID_STATUS_TRANSITION", "Status change not allowed");
    }
}
