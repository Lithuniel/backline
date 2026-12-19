package com.backline.common.persistence;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

class LikePatternsTest {

    @Test
    @DisplayName("It builds a contains pattern in lower case")
    void testContains() {
        assertEquals("%jazz bass%", LikePatterns.contains("  Jazz Bass "));
    }

    @Test
    @DisplayName("It builds a starts-with pattern in lower case")
    void testStartsWith() {
        assertEquals("fen%", LikePatterns.startsWith("Fen"));
    }

    @Test
    @DisplayName("It escapes the wildcards and the escape character")
    void testEscapes() {
        assertEquals("%100!%!_!!%", LikePatterns.contains("100%_!"));
        assertEquals("!%!_!!%", LikePatterns.startsWith("%_!"));
    }

    @Test
    @DisplayName("It lowercases without the default locale")
    void testRootLocale() {
        assertEquals("%titan%", LikePatterns.contains("TITAN"));
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"", "   ", "\t"})
    @DisplayName("It returns null for a blank text")
    void testBlank(String text) {
        assertNull(LikePatterns.contains(text));
        assertNull(LikePatterns.startsWith(text));
    }
}
