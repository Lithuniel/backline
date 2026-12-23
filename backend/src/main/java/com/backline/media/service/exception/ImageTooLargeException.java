package com.backline.media.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class ImageTooLargeException extends ApiException {

    public ImageTooLargeException() {
        super(HttpStatus.CONTENT_TOO_LARGE, "IMAGE_TOO_LARGE", "Image dimensions are too large");
    }
}
