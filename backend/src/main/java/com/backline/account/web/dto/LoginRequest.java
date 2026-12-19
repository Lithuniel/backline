package com.backline.account.web.dto;

import com.backline.common.validation.MaxBytes;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @MaxBytes(72) String password) {

    @Override
    public String toString() {
        return "LoginRequest[email=" + email + "]";
    }
}
