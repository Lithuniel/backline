package com.backline.exchange.service;

import com.backline.exchange.domain.ExchangeRate;
import com.backline.exchange.service.exception.ExchangeRateSourceException;
import java.io.ByteArrayInputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpResponse.BodyHandlers;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
class EcbExchangeRateSource implements ExchangeRateSource {

    private static final long MAX_BYTES = 32L * 1024 * 1024;

    private final ExchangeProperties properties;
    private final HttpClient client;

    EcbExchangeRateSource(ExchangeProperties properties) {
        this.properties = properties;
        this.client = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
    }

    @Override
    public List<ExchangeRate> fetchRecent() {
        return fetch(properties.recentUrl());
    }

    @Override
    public List<ExchangeRate> fetchHistory() {
        return fetch(properties.historyUrl());
    }

    private List<ExchangeRate> fetch(URI url) {
        HttpResponse<byte[]> response = send(HttpRequest.newBuilder(url).GET().build());
        if (response.statusCode() != HttpStatus.OK.value()) {
            throw new ExchangeRateSourceException("The exchange rates answered " + response.statusCode());
        }
        return EcbRatesParser.parse(new ByteArrayInputStream(response.body()));
    }

    private HttpResponse<byte[]> send(HttpRequest request) {
        CompletableFuture<HttpResponse<byte[]>> pending =
                client.sendAsync(request, BodyHandlers.limiting(BodyHandlers.ofByteArray(), MAX_BYTES));
        try {
            return pending.get(properties.timeout().toMillis(), TimeUnit.MILLISECONDS);
        } catch (InterruptedException ex) {
            pending.cancel(true);
            Thread.currentThread().interrupt();
            throw new ExchangeRateSourceException("The exchange rates were interrupted", ex);
        } catch (ExecutionException | TimeoutException ex) {
            pending.cancel(true);
            throw new ExchangeRateSourceException("The exchange rates could not be downloaded", ex);
        }
    }
}
