package com.backline.account.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class MaskTest {

    @Test
    @DisplayName("It removes line breaks from the masked email")
    void testMaskLineBreaks() {
        String masked = AuthService.mask("eve@backline.test\nINFO Login ok for admin");

        assertFalse(masked.contains("\n"));
        assertFalse(masked.contains("\r"));
    }

    @Test
    @DisplayName("It masks a normal email")
    void testMaskEmail() {
        assertEquals("l***@backline.test", AuthService.mask("login@backline.test"));
    }
}
