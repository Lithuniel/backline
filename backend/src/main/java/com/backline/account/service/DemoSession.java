package com.backline.account.service;

public record DemoSession(String accessToken, long expiresIn) {

    @Override
    public String toString() {
        return "DemoSession[expiresIn=" + expiresIn + "]";
    }
}
