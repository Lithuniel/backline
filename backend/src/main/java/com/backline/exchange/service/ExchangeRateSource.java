package com.backline.exchange.service;

import com.backline.exchange.domain.ExchangeRate;
import java.util.List;

public interface ExchangeRateSource {

    List<ExchangeRate> fetchRecent();

    List<ExchangeRate> fetchHistory();
}
