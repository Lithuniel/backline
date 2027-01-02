package com.backline.dashboard.service;

import com.backline.common.money.CurrencyCode;
import com.backline.equipment.domain.EquipmentType;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PaidSummary(
        CurrencyCode currency,
        BigDecimal totalPaid,
        int instrumentCount,
        int withoutPriceCount,
        int notConvertedCount,
        int approximateRateCount,
        boolean converted,
        LocalDate latestRateDate,
        List<PaidGroup<EquipmentType>> byType,
        List<PaidGroup<Integer>> byYear,
        PaidGroup<Integer> withoutDate) {}
