package com.backline.account.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class InvalidTokenException extends ApiException {

    public InvalidTokenException() {
        super(HttpStatus.BAD_REQUEST, "INVALID_TOKEN", "The link is not valid or has expired");
    }
}
