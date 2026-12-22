package com.backline.storage;

public class StoredFileNotFoundException extends StorageException {

    public StoredFileNotFoundException(String key) {
        super("Stored file not found: " + key);
    }
}
