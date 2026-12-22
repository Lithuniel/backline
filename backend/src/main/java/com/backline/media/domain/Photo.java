package com.backline.media.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EntityListeners;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.UuidGenerator;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.jpa.domain.support.AuditingEntityListener;

@Entity
@Table(name = "photo")
@EntityListeners(AuditingEntityListener.class)
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Photo {

    @Id
    @GeneratedValue
    @UuidGenerator(style = UuidGenerator.Style.VERSION_7)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID equipmentId;

    @Column(nullable = false, updatable = false, length = 255)
    private String originalFilename;

    @Column(nullable = false, updatable = false, length = 50)
    private String contentType;

    @Column(nullable = false, updatable = false)
    private long sizeBytes;

    @Column(nullable = false, updatable = false, length = 255)
    private String storageKey;

    @Column(nullable = false, updatable = false, length = 255)
    private String thumbnailKey;

    @Setter
    @Column(length = 255)
    private String caption;

    @Setter
    @Column(nullable = false)
    private int sortOrder;

    @CreatedDate
    @Column(nullable = false, updatable = false)
    private Instant createdAt;

    public Photo(
            UUID equipmentId,
            String originalFilename,
            String contentType,
            long sizeBytes,
            String storageKey,
            String thumbnailKey,
            int sortOrder) {
        this.equipmentId = equipmentId;
        this.originalFilename = originalFilename;
        this.contentType = contentType;
        this.sizeBytes = sizeBytes;
        this.storageKey = storageKey;
        this.thumbnailKey = thumbnailKey;
        this.sortOrder = sortOrder;
    }
}
