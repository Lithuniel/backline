package com.backline.equipment.web.dto;

import com.backline.equipment.domain.OwnershipStatus;
import jakarta.validation.constraints.NotNull;

public record StatusChangeRequest(
        @NotNull OwnershipStatus status,
        @NotNull Long version) {
}