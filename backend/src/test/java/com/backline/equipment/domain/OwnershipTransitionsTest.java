package com.backline.equipment.domain;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.Arrays;
import java.util.Set;
import java.util.stream.Stream;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;

class OwnershipTransitionsTest {

    private static final Set<String> ALLOWED = Set.of(
            "OWNED>STOLEN", "STOLEN>OWNED", "OWNED>LOST", "LOST>OWNED");

    @ParameterizedTest(name = "{0} -> {1}")
    @CsvSource({"OWNED, STOLEN", "STOLEN, OWNED", "OWNED, LOST", "LOST, OWNED"})
    @DisplayName("It allows the manual transitions")
    void testAllowed(OwnershipStatus from, OwnershipStatus to) {
        assertTrue(OwnershipTransitions.isManualChangeAllowed(from, to));
    }

    @ParameterizedTest(name = "{0} -> {1}")
    @MethodSource("forbiddenTransitions")
    @DisplayName("It rejects every other transition")
    void testForbidden(OwnershipStatus from, OwnershipStatus to) {
        assertFalse(OwnershipTransitions.isManualChangeAllowed(from, to));
    }

    static Stream<Arguments> forbiddenTransitions() {
        return Arrays.stream(OwnershipStatus.values())
                .flatMap(from -> Arrays.stream(OwnershipStatus.values())
                        .map(to -> Arguments.of(from, to)))
                .filter(pair -> !ALLOWED.contains(pair.get()[0] + ">" + pair.get()[1]));
    }
}