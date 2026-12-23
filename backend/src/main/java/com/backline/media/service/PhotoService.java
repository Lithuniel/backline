package com.backline.media.service;

import com.backline.equipment.service.EquipmentService;
import com.backline.media.domain.Photo;
import com.backline.media.repository.PhotoRepository;
import com.backline.media.service.exception.FileTooLargeException;
import com.backline.media.service.exception.InvalidPhotoOrderException;
import com.backline.media.service.exception.PhotoLimitReachedException;
import com.backline.media.service.exception.PhotoNotFoundException;
import com.backline.storage.FileStorage;
import com.backline.storage.StorageKeys;
import java.io.ByteArrayInputStream;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PhotoService {

    private static final String STORAGE_AREA = "photos";
    private static final String DEFAULT_FILENAME = "photo";
    private static final int MAX_FILENAME_LENGTH = 255;

    private final PhotoRepository photos;
    private final EquipmentService equipment;
    private final FileStorage storage;
    private final ImageInspector inspector;
    private final ImageProcessor processor;
    private final PhotoProperties properties;
    private final ApplicationEventPublisher events;

    public PhotoService(
            PhotoRepository photos,
            EquipmentService equipment,
            FileStorage storage,
            ImageInspector inspector,
            ImageProcessor processor,
            PhotoProperties properties,
            ApplicationEventPublisher events) {
        this.photos = photos;
        this.equipment = equipment;
        this.storage = storage;
        this.inspector = inspector;
        this.processor = processor;
        this.properties = properties;
        this.events = events;
    }

    @Transactional
    public Photo upload(UUID userId, UUID equipmentId, String originalFilename, byte[] content) {
        if (content.length > properties.maxSizeBytes()) {
            throw new FileTooLargeException();
        }
        equipment.lockOwned(userId, equipmentId);
        if (photos.countByEquipmentIdAndUserId(equipmentId, userId) >= properties.maxPerEquipment()) {
            throw new PhotoLimitReachedException();
        }
        ImageInfo info = inspector.inspect(content);
        ProcessedImage image = processor.process(content, info.format());
        if (image.full().length > properties.maxSizeBytes()) {
            throw new FileTooLargeException();
        }
        String fullKey = StorageKeys.newKey(STORAGE_AREA);
        String thumbnailKey = StorageKeys.newKey(STORAGE_AREA);
        events.publishEvent(new PhotoFilesStored(List.of(fullKey, thumbnailKey)));
        store(fullKey, image.full(), info.format());
        store(thumbnailKey, image.thumbnail(), info.format());
        int sortOrder = photos.findMaxSortOrderByEquipmentIdAndUserId(equipmentId, userId)
                .map(max -> max + 1)
                .orElse(0);
        return photos.save(new Photo(
                equipmentId,
                filename(originalFilename),
                info.format().contentType(),
                image.full().length,
                fullKey,
                thumbnailKey,
                sortOrder));
    }

    @Transactional(readOnly = true)
    public List<Photo> list(UUID userId, UUID equipmentId) {
        equipment.requireOwned(userId, equipmentId);
        return photos.findAllByEquipmentIdAndUserId(equipmentId, userId);
    }

    @Transactional(readOnly = true)
    public PhotoFile openFile(UUID userId, UUID equipmentId, UUID photoId, boolean thumbnail) {
        Photo photo = load(userId, equipmentId, photoId);
        String key = thumbnail ? photo.getThumbnailKey() : photo.getStorageKey();
        return new PhotoFile(photo.getContentType(), storage.open(key));
    }

    @Transactional
    public Photo changeCaption(UUID userId, UUID equipmentId, UUID photoId, String caption) {
        Photo photo = load(userId, equipmentId, photoId);
        photo.setCaption(caption == null || caption.isBlank() ? null : caption.strip());
        return photo;
    }

    @Transactional
    public List<Photo> reorder(UUID userId, UUID equipmentId, List<UUID> photoIds) {
        equipment.lockOwned(userId, equipmentId);
        List<Photo> current = photos.findAllByEquipmentIdAndUserId(equipmentId, userId);
        Map<UUID, Photo> byId = current.stream().collect(Collectors.toMap(Photo::getId, Function.identity()));
        Set<UUID> requested = new HashSet<>(photoIds);
        if (photoIds.size() != current.size()
                || requested.size() != photoIds.size()
                || !byId.keySet().equals(requested)) {
            throw new InvalidPhotoOrderException();
        }
        for (int position = 0; position < photoIds.size(); position++) {
            byId.get(photoIds.get(position)).setSortOrder(position);
        }
        return photoIds.stream().map(byId::get).toList();
    }

    @Transactional
    public void delete(UUID userId, UUID equipmentId, UUID photoId) {
        Photo photo = load(userId, equipmentId, photoId);
        photos.deleteByIdAndEquipmentIdAndUserId(photoId, equipmentId, userId);
        events.publishEvent(new PhotoFilesReleased(List.of(photo.getStorageKey(), photo.getThumbnailKey())));
    }

    private Photo load(UUID userId, UUID equipmentId, UUID photoId) {
        equipment.requireOwned(userId, equipmentId);
        return photos.findByIdAndEquipmentIdAndUserId(photoId, equipmentId, userId)
                .orElseThrow(PhotoNotFoundException::new);
    }

    private void store(String key, byte[] content, ImageFormat format) {
        storage.save(key, new ByteArrayInputStream(content), format.contentType(), content.length);
    }

    private static String filename(String original) {
        if (original == null) {
            return DEFAULT_FILENAME;
        }
        String clean = original.replaceAll("\\p{Cntrl}", "").strip();
        String name = clean.substring(Math.max(clean.lastIndexOf('/'), clean.lastIndexOf('\\')) + 1);
        if (name.isEmpty()) {
            return DEFAULT_FILENAME;
        }
        return name.length() > MAX_FILENAME_LENGTH ? name.substring(0, MAX_FILENAME_LENGTH) : name;
    }
}
