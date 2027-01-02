package com.backline.exchange.service.exception;

public class ExchangeRateSourceException extends RuntimeException {

    public ExchangeRateSourceException(String message) {
        super(message);
    }

    public ExchangeRateSourceException(String message, Throwable cause) {
        super(message, cause);
    }
}
