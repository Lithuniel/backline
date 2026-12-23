package com.backline.equipment.service;

import java.util.Collection;
import java.util.Map;
import java.util.UUID;

public interface EquipmentCoverProvider {

    Map<UUID, UUID> findCoverPhotoIds(UUID userId, Collection<UUID> equipmentIds);
}
