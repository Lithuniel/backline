package com.backline.equipment.repository;

import com.backline.equipment.domain.Equipment;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.repository.Repository;

public interface EquipmentRepository extends Repository<Equipment, UUID> {

    Equipment save(Equipment equipment);

    Optional<Equipment> findByIdAndUserId(UUID id, UUID userId);
}