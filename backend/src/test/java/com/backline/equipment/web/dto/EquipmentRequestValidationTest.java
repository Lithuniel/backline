package com.backline.equipment.web.dto;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.core.json.JsonReadFeature;
import tools.jackson.databind.json.JsonMapper;

class EquipmentRequestValidationTest {

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-06-15T10:00:00Z"), ZoneOffset.UTC);
    private static final String E_ACUTE = "" + (char) 0x00E9;
    private static final JsonMapper JSON =
            JsonMapper.builder().enable(JsonReadFeature.ALLOW_SINGLE_QUOTES).build();
    private static final ValidatorFactory FACTORY = Validation.byDefaultProvider()
            .configure()
            .clockProvider(() -> CLOCK)
            .buildValidatorFactory();
    private static final Validator VALIDATOR = FACTORY.getValidator();

    @AfterAll
    static void closeFactory() {
        FACTORY.close();
    }

    @ParameterizedTest(name = "{0}")
    @ValueSource(
            strings = {
                "",
                "'manufactureYear':1800",
                "'manufactureYear':2026",
                "'acquisitionDate':'2026-06-15'",
                "'acquisitionDate':'1800-01-01'",
                "'weightKg':0.01",
                "'weightKg':999.99",
                "'acquisitionValue':0",
                "'acquisitionValue':9999999999.99",
                "'hasCase':true,'caseNotes':'Tweed hard case'",
                "'caseNotes':'   '",
                "'stringDetails':{'numberOfStrings':1}",
                "'stringDetails':{'numberOfStrings':12}"
            })
    @DisplayName("It accepts valid values and limits")
    void testValid(String fields) {
        assertEquals(Set.of(), violations(guitar(fields), CreateEquipmentRequest.class));
    }

    @ParameterizedTest(name = "{1}")
    @MethodSource("invalidFields")
    @DisplayName("It rejects each invalid field")
    void testInvalid(String fields, String path) {
        assertEquals(Set.of(path), violations(guitar(fields), CreateEquipmentRequest.class));
    }

    static Stream<Arguments> invalidFields() {
        return Stream.of(
                Arguments.of("'brand':'" + "x".repeat(101) + "'", "brand"),
                Arguments.of("'model':'" + "x".repeat(101) + "'", "model"),
                Arguments.of("'serialNumber':'" + "x".repeat(101) + "'", "serialNumber"),
                Arguments.of("'countryOfManufacture':'" + "x".repeat(61) + "'", "countryOfManufacture"),
                Arguments.of("'color':'" + "x".repeat(61) + "'", "color"),
                Arguments.of("'invoiceNumber':'" + "x".repeat(61) + "'", "invoiceNumber"),
                Arguments.of("'usualLocation':'" + "x".repeat(101) + "'", "usualLocation"),
                Arguments.of("'hasCase':true,'caseNotes':'" + "x".repeat(256) + "'", "caseNotes"),
                Arguments.of("'modifications':'" + E_ACUTE.repeat(32768) + "'", "modifications"),
                Arguments.of("'distinguishingMarks':'" + E_ACUTE.repeat(32768) + "'", "distinguishingMarks"),
                Arguments.of("'notes':'" + E_ACUTE.repeat(32768) + "'", "notes"),
                Arguments.of("'manufactureYear':1799", "manufactureYear"),
                Arguments.of("'manufactureYear':2027", "manufactureYear"),
                Arguments.of("'acquisitionDate':'2026-06-16'", "acquisitionDate"),
                Arguments.of("'acquisitionDate':'1799-12-31'", "acquisitionDate"),
                Arguments.of("'weightKg':0", "weightKg"),
                Arguments.of("'weightKg':1000", "weightKg"),
                Arguments.of("'weightKg':1.234", "weightKg"),
                Arguments.of("'acquisitionValue':-1", "acquisitionValue"),
                Arguments.of("'acquisitionValue':12345678901", "acquisitionValue"),
                Arguments.of("'caseNotes':'Gig bag'", "caseNotesAllowed"),
                Arguments.of("'stringDetails':{'numberOfStrings':0}", "stringDetails.numberOfStrings"),
                Arguments.of("'stringDetails':{'numberOfStrings':13}", "stringDetails.numberOfStrings"),
                Arguments.of("'stringDetails':{'finishNotes':'" + "x".repeat(256) + "'}", "stringDetails.finishNotes"));
    }

    @ParameterizedTest(name = "{1}")
    @MethodSource("invalidFields")
    @DisplayName("It rejects each invalid field on update")
    void testInvalidOnUpdate(String fields, String path) {
        assertEquals(Set.of(path), violations(guitar("'version':0," + fields), UpdateEquipmentRequest.class));
    }

    @Test
    @DisplayName("It requires the equipment type")
    void testMissingType() {
        assertEquals(
                Set.of("equipmentType"),
                violations("{'brand':'Fender','model':'Stratocaster'}", CreateEquipmentRequest.class));
    }

    @Test
    @DisplayName("It rejects blank brand and model")
    void testBlankBrandAndModel() {
        assertEquals(
                Set.of("brand", "model"),
                violations(
                        "{'equipmentType':'ELECTRIC_GUITAR','brand':'   ','model':''}", CreateEquipmentRequest.class));
    }

    @Test
    @DisplayName("It normalizes free texts")
    void testNormalizesTexts() {
        CreateEquipmentRequest request = JSON.readValue(
                "{'equipmentType':'BASS_GUITAR','brand':' Fender ','model':'Precision\\t',"
                        + "'serialNumber':'   ','stringDetails':{'finishNotes':' Relic '}}",
                CreateEquipmentRequest.class);

        assertEquals("Fender", request.brand());
        assertEquals("Precision", request.model());
        assertNull(request.serialNumber());
        assertEquals("Relic", request.stringDetails().finishNotes());
    }

    @Test
    @DisplayName("It requires the version on update")
    void testUpdateRequiresVersion() {
        assertEquals(Set.of("version"), violations(guitar(""), UpdateEquipmentRequest.class));
    }

    @Test
    @DisplayName("It accepts an update with version")
    void testUpdateValid() {
        assertEquals(Set.of(), violations(guitar("'version':3"), UpdateEquipmentRequest.class));
    }

    @Test
    @DisplayName("It requires status and version on status change")
    void testStatusRequiresFields() {
        assertEquals(Set.of("status", "version"), violations("{}", StatusChangeRequest.class));
    }

    private static String guitar(String fields) {
        String base = "'equipmentType':'ELECTRIC_GUITAR','brand':'Fender','model':'Stratocaster'";
        return "{" + base + (fields.isEmpty() ? "" : "," + fields) + "}";
    }

    private static Set<String> violations(String json, Class<?> type) {
        return VALIDATOR.validate(JSON.readValue(json, type)).stream()
                .map(violation -> violation.getPropertyPath().toString())
                .collect(Collectors.toSet());
    }
}
