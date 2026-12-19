package com.backline.common.error;

import org.springframework.http.HttpStatus;

public class VersionConflictException extends ApiException {

    public static final String MESSAGE = "The resource was modified by another request";

    public VersionConflictException() {
        super(HttpStatus.CONFLICT, "VERSION_CONFLICT", MESSAGE);
    }
}
