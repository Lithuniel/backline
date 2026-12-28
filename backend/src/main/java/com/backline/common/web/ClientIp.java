package com.backline.common.web;

import jakarta.servlet.http.HttpServletRequest;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.util.Arrays;
import java.util.HexFormat;

public final class ClientIp {

    public static final String HEADER = "X-Client-IP";

    private static final int IPV6_NETWORK_BYTES = 8;

    private ClientIp() {}

    public static String of(HttpServletRequest request) {
        String forwarded = request.getHeader(HEADER);
        if (forwarded == null) {
            return request.getRemoteAddr();
        }
        try {
            return networkOf(InetAddress.ofLiteral(forwarded.strip()));
        } catch (IllegalArgumentException ex) {
            return request.getRemoteAddr();
        }
    }

    private static String networkOf(InetAddress address) {
        if (address instanceof Inet6Address) {
            byte[] network = Arrays.copyOf(address.getAddress(), IPV6_NETWORK_BYTES);
            return HexFormat.of().formatHex(network) + "/64";
        }
        return address.getHostAddress();
    }
}
