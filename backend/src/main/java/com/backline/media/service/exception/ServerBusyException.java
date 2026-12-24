package com.backline.media.service.exception;

import com.backline.common.error.RetryLaterException;
import java.time.Duration;
import org.springframework.http.HttpStatus;

public class ServerBusyException extends RetryLaterException {

    private static final Duration RETRY_AFTER = Duration.ofSeconds(5);

    public ServerBusyException() {
        super(HttpStatus.SERVICE_UNAVAILABLE, "SERVER_BUSY", "Too many uploads at once, try again soon", RETRY_AFTER);
    }
}
