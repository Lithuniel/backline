package com.backline.common.web;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.mock.web.MockHttpServletRequest;

class ClientIpTest {

    @Test
    @DisplayName("It reads the address sent by the frontend")
    void testHeader() {
        assertEquals("203.0.113.7", clientIp("203.0.113.7"));
    }

    @Test
    @DisplayName("It groups IPv6 addresses by network")
    void testIpv6Network() {
        assertEquals(clientIp("2001:db8:1:2::1"), clientIp("2001:db8:1:2:ffff::9"));
        assertNotEquals(clientIp("2001:db8:1:2::1"), clientIp("2001:db8:1:3::1"));
    }

    @Test
    @DisplayName("It treats a mapped IPv4 address as IPv4")
    void testMappedIpv4() {
        assertEquals("203.0.113.7", clientIp("::ffff:203.0.113.7"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"", "unknown", "example.com", "203.0.113.7, 1.1.1.1", "999.1.1.1"})
    @DisplayName("It uses the connection address when the header is not an address")
    void testInvalidHeader(String header) {
        assertEquals("10.0.0.5", clientIp(header));
    }

    @Test
    @DisplayName("It uses the connection address without the header")
    void testNoHeader() {
        assertEquals("10.0.0.5", ClientIp.of(request()));
    }

    private static String clientIp(String header) {
        MockHttpServletRequest request = request();
        request.addHeader(ClientIp.HEADER, header);
        return ClientIp.of(request);
    }

    private static MockHttpServletRequest request() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRemoteAddr("10.0.0.5");
        return request;
    }
}
