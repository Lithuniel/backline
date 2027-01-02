package com.backline.equipment.domain;

import com.backline.common.money.CurrencyCode;
import java.math.BigDecimal;
import java.time.LocalDate;

public record Acquisition(EquipmentType equipmentType, LocalDate date, BigDecimal value, CurrencyCode currency) {}
