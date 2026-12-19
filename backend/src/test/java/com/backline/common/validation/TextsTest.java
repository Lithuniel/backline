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

    private static final String NO_BREAK_SPACE = "" + (char) 0x00A0;
    private static final String FIGURE_SPACE = "" + (char) 0x2007;
    private static final String NARROW_NO_BREAK_SPACE = "" + (char) 0x202F;
    private static final String IDEOGRAPHIC_SPACE = "" + (char) 0x3000;
    private static final String ZERO_WIDTH_SPACE = "" + (char) 0x200B;
    private static final String BYTE_ORDER_MARK = "" + (char) 0xFEFF;
    private static final String COMBINING_DIAERESIS = "" + (char) 0x0308;
    private static final String O_WITH_DIAERESIS = "" + (char) 0x00F6;

    @Test
    @DisplayName("It keeps null as null")
    void testNull() {
        assertNull(Texts.normalize(null));
    }

    @ParameterizedTest
    @ValueSource(
            strings = {
                "",
                "   ",
                "\t",
                "\n  \n",
                "\r\n",
                NO_BREAK_SPACE,
                FIGURE_SPACE + NARROW_NO_BREAK_SPACE,
                IDEOGRAPHIC_SPACE,
                ZERO_WIDTH_SPACE,
                BYTE_ORDER_MARK,
                " " + NO_BREAK_SPACE + "\t" + ZERO_WIDTH_SPACE + "\r\n" + IDEOGRAPHIC_SPACE
            })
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
                Arguments.of("SN123" + NO_BREAK_SPACE, "SN123"),
                Arguments.of(NARROW_NO_BREAK_SPACE + "SN123" + FIGURE_SPACE, "SN123"),
                Arguments.of(BYTE_ORDER_MARK + "SN123", "SN123"),
                Arguments.of(ZERO_WIDTH_SPACE + "SN123" + ZERO_WIDTH_SPACE, "SN123"));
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
        assertEquals("H" + O_WITH_DIAERESIS + "fner", Texts.normalize("Ho" + COMBINING_DIAERESIS + "fner"));
    }
}
