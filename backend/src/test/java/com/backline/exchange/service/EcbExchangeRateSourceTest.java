package com.backline.exchange.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.backline.exchange.service.exception.ExchangeRateSourceException;
import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.CountDownLatch;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class EcbExchangeRateSourceTest {

    private final CountDownLatch release = new CountDownLatch(1);
    private HttpServer server;

    @BeforeEach
    void startServer() throws IOException {
        server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.start();
    }

    @AfterEach
    void stopServer() {
        release.countDown();
        server.stop(0);
    }

    @Test
    @DisplayName("It downloads the recent rates and the history")
    void testDownload() {
        answer("/recent", 200, EcbRatesParserTest.TWO_DAYS);
        answer("/history", 200, EcbRatesParserTest.TWO_DAYS);

        assertEquals(3, source().fetchRecent().size());
        assertEquals(3, source().fetchHistory().size());
    }

    @Test
    @DisplayName("It fails when the server does not answer 200")
    void testStatus() {
        answer("/recent", 503, "down");

        assertThrows(ExchangeRateSourceException.class, () -> source().fetchRecent());
    }

    @Test
    @DisplayName("It gives up when the answer never ends")
    void testTimeout() {
        server.createContext("/recent", exchange -> {
            exchange.sendResponseHeaders(200, 0);
            exchange.getResponseBody().write('<');
            exchange.getResponseBody().flush();
            try {
                release.await();
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
            }
            exchange.close();
        });

        assertThrows(ExchangeRateSourceException.class, () -> source().fetchRecent());
    }

    private void answer(String path, int status, String body) {
        server.createContext(path, exchange -> {
            byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(status, bytes.length);
            exchange.getResponseBody().write(bytes);
            exchange.close();
        });
    }

    private EcbExchangeRateSource source() {
        String base = "http://localhost:" + server.getAddress().getPort();
        return new EcbExchangeRateSource(new ExchangeProperties(
                URI.create(base + "/recent"), URI.create(base + "/history"), Duration.ofSeconds(1)));
    }
}
