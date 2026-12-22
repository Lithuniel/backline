package com.backline.media.service;

import java.util.List;

public record PhotoFilesReleased(List<String> keys) {

    public PhotoFilesReleased {
        keys = List.copyOf(keys);
    }
}
