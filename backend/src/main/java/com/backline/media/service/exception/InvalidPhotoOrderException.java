package com.backline.media.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class InvalidPhotoOrderException extends ApiException {

    public InvalidPhotoOrderException() {
        super(HttpStatus.BAD_REQUEST, "INVALID_PHOTO_ORDER", "The new order must list every photo exactly once");
    }
}
