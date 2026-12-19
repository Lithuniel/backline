package com.backline.equipment.service;

import com.backline.common.persistence.LikePatterns;
import com.backline.equipment.repository.EquipmentRepository;
import com.backline.equipment.repository.KnownBrandRepository;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class BrandSuggestionService {

    private static final int LIMIT = 10;

    private final KnownBrandRepository knownBrands;
    private final EquipmentRepository equipment;

    public BrandSuggestionService(KnownBrandRepository knownBrands, EquipmentRepository equipment) {
        this.knownBrands = knownBrands;
        this.equipment = equipment;
    }

    @Transactional(readOnly = true)
    public List<String> suggest(UUID userId, String text) {
        String pattern = LikePatterns.startsWith(text);
        if (pattern == null) {
            return List.of();
        }

        Map<String, String> byKey = new TreeMap<>();
        knownBrands.findNamesLike(pattern).forEach(name -> byKey.putIfAbsent(key(name), name));
        equipment.findBrandsByUserId(userId, pattern).forEach(name -> byKey.putIfAbsent(key(name), name));

        return byKey.values().stream().limit(LIMIT).toList();
    }

    private static String key(String brand) {
        return brand.toLowerCase(Locale.ROOT);
    }
}
