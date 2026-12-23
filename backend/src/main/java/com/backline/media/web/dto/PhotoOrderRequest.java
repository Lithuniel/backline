package com.backline.media.web.dto;

import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;

public record PhotoOrderRequest(@NotNull List<@NotNull UUID> photoIds) {}
