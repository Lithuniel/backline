package com.backline.media.service;

import com.backline.equipment.service.EquipmentDeleting;
import com.backline.media.repository.PhotoRepository;
import com.backline.storage.FileStorage;
import com.backline.storage.StorageException;
import java.util.List;
import java.util.stream.Stream;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class PhotoFileCleanup {

    private static final Logger log = LoggerFactory.getLogger(PhotoFileCleanup.class);

    private final PhotoRepository photos;
    private final FileStorage storage;
    private final ApplicationEventPublisher events;

    public PhotoFileCleanup(PhotoRepository photos, FileStorage storage, ApplicationEventPublisher events) {
        this.photos = photos;
        this.storage = storage;
        this.events = events;
    }

    @EventListener
    public void onEquipmentDeleting(EquipmentDeleting event) {
        List<String> keys = photos.findAllByEquipmentIdAndUserId(event.equipmentId(), event.userId()).stream()
                .flatMap(photo -> Stream.of(photo.getStorageKey(), photo.getThumbnailKey()))
                .toList();
        if (!keys.isEmpty()) {
            events.publishEvent(new PhotoFilesReleased(keys));
        }
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onFilesReleased(PhotoFilesReleased event) {
        for (String key : event.keys()) {
            try {
                storage.delete(key);
            } catch (StorageException e) {
                log.warn("Could not delete stored file {}", key, e);
            }
        }
    }
}
