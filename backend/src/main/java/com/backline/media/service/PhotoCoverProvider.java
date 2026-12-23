package com.backline.media.service;

import com.backline.equipment.service.EquipmentCoverProvider;
import com.backline.media.repository.PhotoCover;
import com.backline.media.repository.PhotoRepository;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class PhotoCoverProvider implements EquipmentCoverProvider {

    private final PhotoRepository photos;

    public PhotoCoverProvider(PhotoRepository photos) {
        this.photos = photos;
    }

    @Override
    @Transactional(readOnly = true)
    public Map<UUID, UUID> findCoverPhotoIds(UUID userId, Collection<UUID> equipmentIds) {
        Map<UUID, UUID> covers = new HashMap<>();
        if (equipmentIds.isEmpty()) {
            return covers;
        }
        for (PhotoCover cover : photos.findCoversByEquipmentIdInAndUserId(equipmentIds, userId)) {
            covers.putIfAbsent(cover.equipmentId(), cover.photoId());
        }
        return covers;
    }
}
