package com.backline.media.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class PhotoNotFoundException extends ApiException {

    public PhotoNotFoundException() {
        super(HttpStatus.NOT_FOUND, "PHOTO_NOT_FOUND", "Photo not found");
    }
}
