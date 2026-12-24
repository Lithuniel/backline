package com.backline.storage;

import java.nio.file.Path;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("backline.storage.local")
public record StorageProperties(String basePath) {

    public StorageProperties {
        if (basePath == null || basePath.isBlank()) {
            throw new IllegalArgumentException("Storage base path is missing (set STORAGE_PATH)");
        }
    }

    public Path directory() {
        return Path.of(basePath).toAbsolutePath().normalize();
    }
}
