package com.backline.account.web.dto;

import com.backline.account.service.DemoSession;

public record DemoSessionResponse(String tokenType, String accessToken, long expiresIn) {

    public static DemoSessionResponse from(DemoSession session) {
        return new DemoSessionResponse("Bearer", session.accessToken(), session.expiresIn());
    }

    @Override
    public String toString() {
        return "DemoSessionResponse[tokenType=" + tokenType + ", expiresIn=" + expiresIn + "]";
    }
}
