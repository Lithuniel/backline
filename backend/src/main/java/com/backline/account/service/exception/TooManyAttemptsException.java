package com.backline.account.service.exception;

import com.backline.common.error.RetryLaterException;
import java.time.Duration;
import org.springframework.http.HttpStatus;

public class TooManyAttemptsException extends RetryLaterException {

    public TooManyAttemptsException(Duration retryAfter) {
        super(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_ATTEMPTS", "Too many attempts, try again later", retryAfter);
    }
}
