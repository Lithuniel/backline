package com.backline.equipment.repository;

import com.backline.equipment.domain.StringInstrumentDetails;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.repository.Repository;

public interface StringInstrumentDetailsRepository extends Repository<StringInstrumentDetails, UUID> {

    StringInstrumentDetails save(StringInstrumentDetails details);

    Optional<StringInstrumentDetails> findByEquipmentIdAndEquipmentUserId(UUID equipmentId, UUID userId);

    void deleteByEquipmentIdAndEquipmentUserId(UUID equipmentId, UUID userId);
}
