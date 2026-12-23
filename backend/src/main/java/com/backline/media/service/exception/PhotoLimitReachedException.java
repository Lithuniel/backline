package com.backline.media.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class PhotoLimitReachedException extends ApiException {

    public PhotoLimitReachedException() {
        super(HttpStatus.CONFLICT, "PHOTO_LIMIT_REACHED", "Photo limit reached for this equipment");
    }
}
