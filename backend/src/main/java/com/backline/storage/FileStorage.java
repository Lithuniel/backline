package com.backline.storage;

import java.io.InputStream;

public interface FileStorage {

    void save(String key, InputStream content, String contentType, long size);

    InputStream open(String key);

    void delete(String key);

    boolean exists(String key);
}
