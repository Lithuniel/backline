package com.backline.exchange.repository;

import com.backline.exchange.domain.ExchangeRate;
import java.sql.Date;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
public class ExchangeRateWriter {

    private static final int BATCH_SIZE = 1000;

    private static final String INSERT =
            "INSERT INTO exchange_rate (currency, rate_date, units_per_eur) VALUES (?, ?, ?)";

    private final JdbcTemplate jdbc;

    public ExchangeRateWriter(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Transactional
    public void insertAll(List<ExchangeRate> rates) {
        jdbc.batchUpdate(INSERT, rates, BATCH_SIZE, (statement, rate) -> {
            statement.setString(1, rate.getCurrency().name());
            statement.setDate(2, Date.valueOf(rate.getRateDate()));
            statement.setBigDecimal(3, rate.getUnitsPerEur());
        });
    }
}
