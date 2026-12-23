package com.backline.media.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class UnsupportedImageException extends ApiException {

    public UnsupportedImageException() {
        super(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "UNSUPPORTED_IMAGE", "Only JPEG and PNG images are supported");
    }
}
