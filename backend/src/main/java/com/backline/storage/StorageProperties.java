package com.backline.storage;

import java.nio.file.Path;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("backline.storage.local")
public record StorageProperties(Path basePath) {

    public StorageProperties {
        if (basePath == null) {
            throw new IllegalArgumentException("Storage base path is missing (set STORAGE_PATH)");
        }
    }
}
