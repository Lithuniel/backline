package com.backline.equipment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.support.AbstractMySqlIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class EquipmentMigrationTest extends AbstractMySqlIntegrationTest {

    private static final String OWNER_ID = "00000000-0000-7000-8000-0000000000a1";

    private static final String INSERT_EQUIPMENT = """
            INSERT INTO equipment (id, user_id, equipment_type, brand, model, weight_kg, acquisition_value,
                                   ownership_status, version, created_at, updated_at)
            VALUES (UUID_TO_BIN(?), UUID_TO_BIN(?), 'ELECTRIC_GUITAR', 'Fender', 'Stratocaster', ?, ?,
                    'OWNED', 0, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
            """;

    private static final String INSERT_DETAILS = """
            INSERT INTO string_instrument_details (equipment_id, number_of_strings) VALUES (UUID_TO_BIN(?), ?)
            """;

    private static final String INSERT_EQUIPMENT_WITH_CASE = """
            INSERT INTO equipment (id, user_id, equipment_type, brand, model, has_case, case_notes,
                                   ownership_status, version, created_at, updated_at)
            VALUES (UUID_TO_BIN(?), UUID_TO_BIN(?), 'ELECTRIC_GUITAR', ?, ?, ?, ?,
                    'OWNED', 0, UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
            """;

    @Autowired
    private JdbcTemplate jdbc;

    @BeforeEach
    void createOwner() {
        jdbc.update("""
                INSERT IGNORE INTO app_user (id, email, password_hash, display_name, created_at, updated_at)
                VALUES (UUID_TO_BIN(?), 'equipment-owner@backline.test', 'hash', 'Owner',
                        UTC_TIMESTAMP(6), UTC_TIMESTAMP(6))
                """, OWNER_ID);
    }

    @Test
    @DisplayName("It rejects a weight of zero")
    void testWeightCheck() {
        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> jdbc.update(INSERT_EQUIPMENT, "00000000-0000-7000-8000-0000000000b1", OWNER_ID, 0, null));

        assertTrue(error.getMessage().contains("ck_equipment_weight_kg"));
    }

    @Test
    @DisplayName("It rejects a negative acquisition value")
    void testAcquisitionValueCheck() {
        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> jdbc.update(INSERT_EQUIPMENT, "00000000-0000-7000-8000-0000000000b2", OWNER_ID, null, -1));

        assertTrue(error.getMessage().contains("ck_equipment_acquisition_value"));
    }

    @Test
    @DisplayName("It accepts an acquisition value of zero")
    void testZeroAcquisitionValue() {
        assertEquals(1, jdbc.update(INSERT_EQUIPMENT, "00000000-0000-7000-8000-0000000000b3", OWNER_ID, null, 0));
    }

    @Test
    @DisplayName("It stores existing values in euros")
    void testDefaultCurrency() {
        String id = "00000000-0000-7000-8000-0000000000c1";
        jdbc.update(INSERT_EQUIPMENT, id, OWNER_ID, null, 100);

        assertEquals(
                "EUR",
                jdbc.queryForObject(
                        "SELECT acquisition_currency FROM equipment WHERE id = UUID_TO_BIN(?)", String.class, id));
    }

    @Test
    @DisplayName("It rejects an unknown currency")
    void testCurrencyCheck() {
        String id = "00000000-0000-7000-8000-0000000000c2";
        jdbc.update(INSERT_EQUIPMENT, id, OWNER_ID, null, 100);

        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> jdbc.update("UPDATE equipment SET acquisition_currency = 'ESP' WHERE id = UUID_TO_BIN(?)", id));

        assertTrue(error.getMessage().contains("ck_equipment_acquisition_currency"));
    }

    @Test
    @DisplayName("It rejects an unknown user")
    void testUnknownUser() {
        assertThrows(
                DataIntegrityViolationException.class,
                () -> jdbc.update(
                        INSERT_EQUIPMENT,
                        "00000000-0000-7000-8000-0000000000b4",
                        "00000000-0000-7000-8000-0000000000ff",
                        null,
                        null));
    }

    @Test
    @DisplayName("It rejects zero strings")
    void testTooFewStrings() {
        jdbc.update(INSERT_EQUIPMENT, "00000000-0000-7000-8000-0000000000b5", OWNER_ID, null, null);

        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> jdbc.update(INSERT_DETAILS, "00000000-0000-7000-8000-0000000000b5", 0));

        assertTrue(error.getMessage().contains("ck_string_instrument_details_number_of_strings"));
    }

    @Test
    @DisplayName("It rejects thirteen strings")
    void testTooManyStrings() {
        jdbc.update(INSERT_EQUIPMENT, "00000000-0000-7000-8000-0000000000b6", OWNER_ID, null, null);

        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> jdbc.update(INSERT_DETAILS, "00000000-0000-7000-8000-0000000000b6", 13));

        assertTrue(error.getMessage().contains("ck_string_instrument_details_number_of_strings"));
    }

    @Test
    @DisplayName("It deletes the details with their equipment")
    void testDetailsCascade() {
        jdbc.update(INSERT_EQUIPMENT, "00000000-0000-7000-8000-0000000000b7", OWNER_ID, null, null);
        jdbc.update(INSERT_DETAILS, "00000000-0000-7000-8000-0000000000b7", 6);

        jdbc.update("DELETE FROM equipment WHERE id = UUID_TO_BIN('00000000-0000-7000-8000-0000000000b7')");

        assertEquals(0, jdbc.queryForObject("""
                SELECT COUNT(*) FROM string_instrument_details
                WHERE equipment_id = UUID_TO_BIN('00000000-0000-7000-8000-0000000000b7')
                """, Integer.class));
    }

    @Test
    @DisplayName("It declares the unique key on id and user")
    void testIdUserUniqueKey() {
        assertEquals(2, jdbc.queryForObject("""
                SELECT COUNT(*) FROM information_schema.statistics
                WHERE table_schema = DATABASE() AND table_name = 'equipment'
                  AND index_name = 'ux_equipment_id_user' AND non_unique = 0
                """, Integer.class));
    }

    @Test
    @DisplayName("It rejects a blank brand")
    void testBlankBrand() {
        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> jdbc.update(
                        INSERT_EQUIPMENT_WITH_CASE,
                        "00000000-0000-7000-8000-0000000000c1",
                        OWNER_ID,
                        "   ",
                        "Stratocaster",
                        false,
                        null));

        assertTrue(error.getMessage().contains("ck_equipment_brand_not_blank"));
    }

    @Test
    @DisplayName("It rejects a blank model")
    void testBlankModel() {
        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> jdbc.update(
                        INSERT_EQUIPMENT_WITH_CASE,
                        "00000000-0000-7000-8000-0000000000c2",
                        OWNER_ID,
                        "Fender",
                        "",
                        false,
                        null));

        assertTrue(error.getMessage().contains("ck_equipment_model_not_blank"));
    }

    @Test
    @DisplayName("It rejects case notes without a case")
    void testCaseNotesWithoutCase() {
        DataAccessException error = assertThrows(
                DataAccessException.class,
                () -> jdbc.update(
                        INSERT_EQUIPMENT_WITH_CASE,
                        "00000000-0000-7000-8000-0000000000c3",
                        OWNER_ID,
                        "Fender",
                        "Stratocaster",
                        false,
                        "Black tolex case"));

        assertTrue(error.getMessage().contains("ck_equipment_case_notes"));
    }

    @Test
    @DisplayName("It accepts case notes with a case")
    void testCaseNotesWithCase() {
        assertEquals(
                1,
                jdbc.update(
                        INSERT_EQUIPMENT_WITH_CASE,
                        "00000000-0000-7000-8000-0000000000c4",
                        OWNER_ID,
                        "Fender",
                        "Stratocaster",
                        true,
                        "Black tolex case"));
    }
}
