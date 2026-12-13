package com.backline.account.service;

public record AuthTokens(String accessToken, long expiresIn, String refreshToken) {
}