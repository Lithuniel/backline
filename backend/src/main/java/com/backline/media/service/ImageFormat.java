package com.backline.media.service;

public enum ImageFormat {
    JPEG("image/jpeg", "jpeg"),
    PNG("image/png", "png");

    private final String contentType;
    private final String formatName;

    ImageFormat(String contentType, String formatName) {
        this.contentType = contentType;
        this.formatName = formatName;
    }

    public String contentType() {
        return contentType;
    }

    public String formatName() {
        return formatName;
    }
}
