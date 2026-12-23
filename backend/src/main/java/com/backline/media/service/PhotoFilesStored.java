package com.backline.media.service;

import java.util.List;

public record PhotoFilesStored(List<String> keys) {

    public PhotoFilesStored {
        keys = List.copyOf(keys);
    }
}
