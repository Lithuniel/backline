package com.backline.dashboard.service;

import com.backline.common.money.CurrencyCode;
import com.backline.equipment.domain.Acquisition;
import com.backline.equipment.domain.EquipmentType;
import com.backline.equipment.service.EquipmentService;
import com.backline.exchange.service.Conversion;
import com.backline.exchange.service.ExchangeService;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private final EquipmentService equipment;
    private final ExchangeService exchange;

    public DashboardService(EquipmentService equipment, ExchangeService exchange) {
        this.equipment = equipment;
        this.exchange = exchange;
    }

    @Transactional(readOnly = true)
    public PaidSummary paid(UUID userId, CurrencyCode currency) {
        List<Acquisition> owned = equipment.ownedAcquisitions(userId);
        List<Acquisition> priced =
                owned.stream().filter(item -> item.value() != null).toList();
        List<PaidItem> paid = new ArrayList<>();
        for (Acquisition item : priced) {
            convert(item, currency).ifPresent(paid::add);
        }
        boolean converted = priced.stream().anyMatch(item -> item.currency() != currency);
        List<PaidItem> undated =
                paid.stream().filter(item -> item.year() == null).toList();
        return new PaidSummary(
                currency,
                total(currency, paid),
                owned.size(),
                owned.size() - priced.size(),
                priced.size() - paid.size(),
                (int) paid.stream().filter(item -> !item.exactDate()).count(),
                converted,
                converted ? exchange.latestDate().orElse(null) : null,
                groups(
                        currency,
                        paid,
                        PaidItem::type,
                        Comparator.comparing((PaidGroup<EquipmentType> group) -> group.paid())
                                .reversed()
                                .thenComparing(PaidGroup::key)),
                groups(
                        currency,
                        paid.stream().filter(item -> item.year() != null).toList(),
                        PaidItem::year,
                        Comparator.comparing((PaidGroup<Integer> group) -> group.key())),
                undated.isEmpty() ? null : new PaidGroup<>(null, undated.size(), total(currency, undated)));
    }

    private Optional<PaidItem> convert(Acquisition item, CurrencyCode currency) {
        Integer year = item.date() == null ? null : item.date().getYear();
        Optional<Conversion> conversion = exchange.convert(item.value(), item.currency(), currency, item.date());
        return conversion.map(result -> new PaidItem(item.equipmentType(), year, result.amount(), result.exactDate()));
    }

    private static <K> List<PaidGroup<K>> groups(
            CurrencyCode currency, List<PaidItem> items, Function<PaidItem, K> key, Comparator<PaidGroup<K>> order) {
        return items.stream().collect(Collectors.groupingBy(key)).entrySet().stream()
                .map(entry ->
                        new PaidGroup<>(entry.getKey(), entry.getValue().size(), total(currency, entry.getValue())))
                .sorted(order)
                .toList();
    }

    private static BigDecimal total(CurrencyCode currency, List<PaidItem> items) {
        return currency.round(items.stream().map(PaidItem::amount).reduce(BigDecimal.ZERO, BigDecimal::add));
    }

    private record PaidItem(EquipmentType type, Integer year, BigDecimal amount, boolean exactDate) {}
}
