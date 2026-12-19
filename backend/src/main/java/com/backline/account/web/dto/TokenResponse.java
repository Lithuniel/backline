package com.backline.account.web.dto;

import com.backline.account.service.AuthTokens;

public record TokenResponse(String tokenType, String accessToken, long expiresIn, String refreshToken) {

    public static TokenResponse from(AuthTokens tokens) {
        return new TokenResponse("Bearer", tokens.accessToken(), tokens.expiresIn(), tokens.refreshToken());
    }

    @Override
    public String toString() {
        return "TokenResponse[tokenType=" + tokenType + ", expiresIn=" + expiresIn + "]";
    }
}
