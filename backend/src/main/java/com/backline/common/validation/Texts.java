package com.backline.common.validation;

import java.text.Normalizer;

public final class Texts {

    private static final char ZERO_WIDTH_SPACE = 0x200B;
    private static final char BYTE_ORDER_MARK = 0xFEFF;

    private Texts() {
    }

    public static String normalize(String value) {
        if (value == null) {
            return null;
        }
        String composed = Normalizer.normalize(value, Normalizer.Form.NFC);
        int start = 0;
        int end = composed.length();
        while (start < end && isPadding(composed.charAt(start))) {
            start++;
        }
        while (end > start && isPadding(composed.charAt(end - 1))) {
            end--;
        }
        return start == end ? null : composed.substring(start, end);
    }

    private static boolean isPadding(char character) {
        return Character.isWhitespace(character)
                || Character.isSpaceChar(character)
                || character == ZERO_WIDTH_SPACE
                || character == BYTE_ORDER_MARK;
    }
}