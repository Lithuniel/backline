package com.backline.common.persistence;

import com.backline.common.validation.Texts;
import java.util.Locale;

public final class LikePatterns {

    private LikePatterns() {}

    public static String contains(String text) {
        String escaped = escape(text);
        return escaped == null ? null : "%" + escaped + "%";
    }

    public static String startsWith(String text) {
        String escaped = escape(text);
        return escaped == null ? null : escaped + "%";
    }

    private static String escape(String text) {
        String normalized = Texts.normalize(text);
        if (normalized == null) {
            return null;
        }
        return normalized
                .toLowerCase(Locale.ROOT)
                .replace("!", "!!")
                .replace("%", "!%")
                .replace("_", "!_");
    }
}
