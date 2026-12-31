package com.backline.account.web.dto;

import com.backline.common.validation.MaxBytes;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        @NotBlank @Size(max = 100) String token,
        @NotBlank @Size(min = 8) @MaxBytes(72) String newPassword) {

    @Override
    public String toString() {
        return "ResetPasswordRequest[]";
    }
}
