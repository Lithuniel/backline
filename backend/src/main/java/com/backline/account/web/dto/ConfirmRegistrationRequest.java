package com.backline.account.web.dto;

import com.backline.common.validation.MaxBytes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ConfirmRegistrationRequest(
        @NotBlank @Size(max = 100) String token,
        @NotBlank @Size(min = 8) @MaxBytes(72) String password,
        @NotBlank @Size(max = 100) String displayName) {

    @Override
    public String toString() {
        return "ConfirmRegistrationRequest[]";
    }
}
