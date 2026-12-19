package com.backline.architecture.fixture;

import com.backline.equipment.domain.Equipment;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.repository.Repository;

interface LeakyRepository extends Repository<Equipment, UUID> {

    Equipment save(Equipment equipment);

    Optional<Equipment> findById(UUID id);
}
