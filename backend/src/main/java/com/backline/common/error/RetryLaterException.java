package com.backline.common.error;

import java.time.Duration;
import org.springframework.http.HttpStatus;

public abstract class RetryLaterException extends ApiException {

    private final Duration retryAfter;

    protected RetryLaterException(HttpStatus status, String code, String message, Duration retryAfter) {
        super(status, code, message);
        this.retryAfter = retryAfter;
    }

    public Duration getRetryAfter() {
        return retryAfter;
    }
}
