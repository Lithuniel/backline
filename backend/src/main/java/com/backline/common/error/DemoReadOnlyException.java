package com.backline.common.error;

import org.springframework.http.HttpStatus;

public class DemoReadOnlyException extends ApiException {

    public DemoReadOnlyException() {
        super(HttpStatus.FORBIDDEN, "DEMO_READ_ONLY", "The demo session is read-only");
    }
}
