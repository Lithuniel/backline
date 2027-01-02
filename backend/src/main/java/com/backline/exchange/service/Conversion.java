package com.backline.exchange.service;

import java.math.BigDecimal;

public record Conversion(BigDecimal amount, boolean exactDate) {}
