CREATE TABLE photo (
    id                BINARY(16)   NOT NULL,
    equipment_id      BINARY(16)   NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    content_type      VARCHAR(50)  NOT NULL,
    size_bytes        BIGINT       NOT NULL,
    storage_key       VARCHAR(255) NOT NULL,
    thumbnail_key     VARCHAR(255) NOT NULL,
    caption           VARCHAR(255) NULL,
    sort_order        INT          NOT NULL,
    created_at        DATETIME(6)  NOT NULL,
    CONSTRAINT pk_photo PRIMARY KEY (id),
    CONSTRAINT ux_photo_storage_key UNIQUE (storage_key),
    CONSTRAINT fk_photo_equipment FOREIGN KEY (equipment_id)
        REFERENCES equipment (id) ON DELETE CASCADE,
    CONSTRAINT ck_photo_content_type CHECK (content_type IN ('image/jpeg', 'image/png')),
    CONSTRAINT ck_photo_size_bytes CHECK (size_bytes BETWEEN 1 AND 10485760),
    CONSTRAINT ck_photo_sort_order CHECK (sort_order >= 0),
    INDEX ix_photo_equipment_sort (equipment_id, sort_order)
);