package com.backline.account.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class DemoNotAvailableException extends ApiException {

    public DemoNotAvailableException() {
        super(HttpStatus.NOT_FOUND, "DEMO_NOT_AVAILABLE", "The demo is not available");
    }
}
