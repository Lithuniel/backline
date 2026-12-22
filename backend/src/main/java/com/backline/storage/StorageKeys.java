package com.backline.storage;

import java.util.UUID;
import java.util.regex.Pattern;

public final class StorageKeys {

    private static final Pattern AREA_FORMAT = Pattern.compile("[a-z]+");
    private static final int PREFIX_LENGTH = 2;

    private StorageKeys() {}

    public static String newKey(String area) {
        if (area == null || !AREA_FORMAT.matcher(area).matches()) {
            throw new IllegalArgumentException("Invalid storage area");
        }
        String id = UUID.randomUUID().toString();
        return area + "/" + id.substring(0, PREFIX_LENGTH) + "/" + id;
    }
}
