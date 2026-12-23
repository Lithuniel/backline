package com.backline.media.service.exception;

import com.backline.common.error.ApiException;
import org.springframework.http.HttpStatus;

public class FileTooLargeException extends ApiException {

    public FileTooLargeException() {
        super(HttpStatus.CONTENT_TOO_LARGE, "FILE_TOO_LARGE", "File is too large");
    }
}
