package com.backline.media.service;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("backline.photos.upload")
public record UploadSlotProperties(
        @Min(1) int maxConcurrent, @NotNull Duration maxWait) {}
