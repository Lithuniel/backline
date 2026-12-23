package com.backline.media.service;

import java.util.Arrays;
import java.util.Objects;

public record ProcessedImage(ImageFormat format, byte[] full, byte[] thumbnail) {

    @Override
    public boolean equals(Object other) {
        return other instanceof ProcessedImage that
                && format == that.format
                && Arrays.equals(full, that.full)
                && Arrays.equals(thumbnail, that.thumbnail);
    }

    @Override
    public int hashCode() {
        return Objects.hash(format, Arrays.hashCode(full), Arrays.hashCode(thumbnail));
    }

    @Override
    public String toString() {
        return "ProcessedImage[format=" + format + ", full=" + full.length + " bytes, thumbnail=" + thumbnail.length
                + " bytes]";
    }
}
