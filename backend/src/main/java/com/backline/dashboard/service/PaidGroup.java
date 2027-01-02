package com.backline.dashboard.service;

import java.math.BigDecimal;

public record PaidGroup<K>(K key, int count, BigDecimal paid) {}
