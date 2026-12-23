package com.backline.media.service;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("backline.photos")
public record PhotoProperties(
        int maxPerEquipment, long maxSizeBytes, long maxPixels, int fullSize, int thumbnailSize, float jpegQuality) {

    private static final long MAX_STORED_BYTES = 10_485_760L;

    public PhotoProperties {
        require(maxPerEquipment >= 1, "max-per-equipment must be at least 1");
        require(maxSizeBytes >= 1 && maxSizeBytes <= MAX_STORED_BYTES, "max-size-bytes must be between 1 and 10 MB");
        require(maxPixels >= 1, "max-pixels must be at least 1");
        require(thumbnailSize >= 1 && thumbnailSize <= fullSize, "thumbnail-size must be between 1 and full-size");
        require(jpegQuality > 0 && jpegQuality <= 1, "jpeg-quality must be above 0 and at most 1");
    }

    private static void require(boolean valid, String message) {
        if (!valid) {
            throw new IllegalArgumentException("Invalid backline.photos." + message);
        }
    }
}
