package com.backline.dashboard.web.dto;

import com.backline.common.money.CurrencyCode;
import com.backline.dashboard.service.PaidGroup;
import com.backline.dashboard.service.PaidSummary;
import com.backline.equipment.domain.EquipmentType;
import java.time.LocalDate;
import java.util.List;

public record DashboardResponse(
        CurrencyCode currency,
        String totalPaid,
        int instrumentCount,
        int withoutPriceCount,
        int notConvertedCount,
        int approximateRateCount,
        boolean converted,
        LocalDate latestRateDate,
        List<PaidByType> byType,
        List<PaidByYear> byYear,
        PaidWithoutDate withoutDate) {

    public record PaidByType(EquipmentType equipmentType, int count, String paid) {}

    public record PaidByYear(int year, int count, String paid) {}

    public record PaidWithoutDate(int count, String paid) {}

    public static DashboardResponse from(PaidSummary summary) {
        return new DashboardResponse(
                summary.currency(),
                summary.totalPaid().toPlainString(),
                summary.instrumentCount(),
                summary.withoutPriceCount(),
                summary.notConvertedCount(),
                summary.approximateRateCount(),
                summary.converted(),
                summary.latestRateDate(),
                summary.byType().stream()
                        .map(group -> new PaidByType(
                                group.key(), group.count(), group.paid().toPlainString()))
                        .toList(),
                summary.byYear().stream()
                        .map(group -> new PaidByYear(
                                group.key(), group.count(), group.paid().toPlainString()))
                        .toList(),
                withoutDate(summary.withoutDate()));
    }

    private static PaidWithoutDate withoutDate(PaidGroup<Integer> group) {
        return group == null
                ? null
                : new PaidWithoutDate(group.count(), group.paid().toPlainString());
    }
}
