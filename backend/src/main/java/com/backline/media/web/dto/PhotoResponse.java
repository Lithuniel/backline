package com.backline.media.web.dto;

import com.backline.media.domain.Photo;
import java.time.Instant;
import java.util.UUID;

public record PhotoResponse(
        UUID id,
        String originalFilename,
        String contentType,
        long sizeBytes,
        String caption,
        int sortOrder,
        Instant createdAt) {

    public static PhotoResponse from(Photo photo) {
        return new PhotoResponse(
                photo.getId(),
                photo.getOriginalFilename(),
                photo.getContentType(),
                photo.getSizeBytes(),
                photo.getCaption(),
                photo.getSortOrder(),
                photo.getCreatedAt());
    }
}
