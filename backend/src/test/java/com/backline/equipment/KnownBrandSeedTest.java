package com.backline.equipment;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.equipment.domain.KnownBrand;
import com.backline.equipment.repository.KnownBrandRepository;
import com.backline.support.AbstractMySqlIntegrationTest;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;

@Transactional
class KnownBrandSeedTest extends AbstractMySqlIntegrationTest {

    @Autowired
    private KnownBrandRepository brands;

    @Test
    @DisplayName("It loads the initial brand list")
    void testSeedLoaded() {
        List<String> names = brands.findAllByOrderByNameAsc().stream()
                .map(KnownBrand::getName)
                .toList();

        assertEquals(172, names.size());
        assertTrue(names.containsAll(List.of("Fender", "Gibson", "Suhr", "Nik Huber", "Höfner", "D'Angelico")));
    }
}
