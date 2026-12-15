package com.backline.common.validation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.util.stream.Stream;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

class TextsTest {

    @Test
    @DisplayName("It keeps null as null")
    void testNull() {
        assertNull(Texts.normalize(null));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "",
            "   ",
            "\t",
            "\n  \n",
            "\r\n",
            " ",
            "  ",
            "　",
            "​",
            "﻿",
            "  \t​\r\n　"})
    @DisplayName("It turns blank or invisible text into null")
    void testBlank(String value) {
        assertNull(Texts.normalize(value));
    }

    @ParameterizedTest
    @MethodSource("paddedValues")
    @DisplayName("It removes padding from both ends")
    void testTrim(String value, String expected) {
        assertEquals(expected, Texts.normalize(value));
    }

    static Stream<Arguments> paddedValues() {
        return Stream.of(
                Arguments.of("  Fender  ", "Fender"),
                Arguments.of("\tSN123\n", "SN123"),
                Arguments.of("\r\nSN123\r\n", "SN123"),
                Arguments.of("SN123 ", "SN123"),
                Arguments.of(" SN123 ", "SN123"),
                Arguments.of("﻿SN123", "SN123"),
                Arguments.of("​SN123​", "SN123"));
    }

    @Test
    @DisplayName("It keeps inner spaces")
    void testInnerSpaces() {
        assertEquals("Les Paul  Custom", Texts.normalize(" Les Paul  Custom "));
    }

    @Test
    @DisplayName("It keeps inner line breaks")
    void testInnerLineBreaks() {
        assertEquals("Refret 2019\nNew nut", Texts.normalize("\nRefret 2019\nNew nut\n"));
    }

    @Test
    @DisplayName("It keeps letter case")
    void testLetterCase() {
        assertEquals("sn123AB", Texts.normalize("sn123AB"));
    }

    @Test
    @DisplayName("It composes accented letters")
    void testComposedAccents() {
        assertEquals("Höfner", Texts.normalize("Höfner"));
    }
}