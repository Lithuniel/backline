package com.backline.account.web.dto;

import com.backline.common.validation.MaxBytes;
import jakarta.validation.constraints.NotBlank;

public record LoginRequest(
        @NotBlank String email,
        @NotBlank @MaxBytes(72) String password
) {

    @Override
    public String toString() {
        return "LoginRequest[email=" + email + "]";
    }
}