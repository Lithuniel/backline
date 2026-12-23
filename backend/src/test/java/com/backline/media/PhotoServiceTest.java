package com.backline.media;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.backline.equipment.service.EquipmentService;
import com.backline.equipment.service.exception.EquipmentNotFoundException;
import com.backline.media.domain.Photo;
import com.backline.media.repository.PhotoRepository;
import com.backline.media.service.ImageInspector;
import com.backline.media.service.ImageProcessor;
import com.backline.media.service.PhotoFile;
import com.backline.media.service.PhotoFilesReleased;
import com.backline.media.service.PhotoFilesStored;
import com.backline.media.service.PhotoProperties;
import com.backline.media.service.PhotoService;
import com.backline.media.service.exception.FileTooLargeException;
import com.backline.media.service.exception.InvalidPhotoOrderException;
import com.backline.media.service.exception.PhotoLimitReachedException;
import com.backline.media.service.exception.PhotoNotFoundException;
import com.backline.media.service.exception.UnsupportedImageException;
import com.backline.storage.FileStorage;
import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

@ExtendWith(MockitoExtension.class)
class PhotoServiceTest {

    private static final UUID USER = UUID.randomUUID();
    private static final UUID EQUIPMENT = UUID.randomUUID();
    private static final int MAX_PHOTOS = 3;

    @Mock
    private PhotoRepository photos;

    @Mock
    private EquipmentService equipment;

    @Mock
    private FileStorage storage;

    @Mock
    private ApplicationEventPublisher events;

    private PhotoService service;

    @BeforeEach
    void setUp() {
        service = service(10_485_760L);
    }

    @Test
    @DisplayName("It stores both files and saves the photo at the end")
    void testUpload() throws IOException {
        when(photos.findMaxSortOrderByEquipmentIdAndUserId(EQUIPMENT, USER)).thenReturn(Optional.of(1));
        when(photos.save(any())).thenAnswer(call -> call.getArgument(0));

        Photo photo = service.upload(USER, EQUIPMENT, "les-paul.jpg", image("tiny.jpg"));

        assertEquals(EQUIPMENT, photo.getEquipmentId());
        assertEquals("les-paul.jpg", photo.getOriginalFilename());
        assertEquals("image/jpeg", photo.getContentType());
        assertEquals(2, photo.getSortOrder());
        InOrder order = inOrder(equipment, events, storage, photos);
        order.verify(equipment).lockOwned(USER, EQUIPMENT);
        order.verify(events)
                .publishEvent(new PhotoFilesStored(List.of(photo.getStorageKey(), photo.getThumbnailKey())));
        order.verify(storage).save(eq(photo.getStorageKey()), any(), eq("image/jpeg"), eq(photo.getSizeBytes()));
        order.verify(storage).save(eq(photo.getThumbnailKey()), any(), eq("image/jpeg"), anyLong());
        order.verify(photos).save(photo);
    }

    @Test
    @DisplayName("It puts the first photo in position zero")
    void testFirstPhoto() throws IOException {
        when(photos.findMaxSortOrderByEquipmentIdAndUserId(EQUIPMENT, USER)).thenReturn(Optional.empty());
        when(photos.save(any())).thenAnswer(call -> call.getArgument(0));

        Photo photo = service.upload(USER, EQUIPMENT, null, image("tiny.png"));

        assertEquals(0, photo.getSortOrder());
        assertEquals("photo", photo.getOriginalFilename());
        assertEquals("image/png", photo.getContentType());
    }

    @Test
    @DisplayName("It keeps only the name of the original file")
    void testFilename() throws IOException {
        when(photos.findMaxSortOrderByEquipmentIdAndUserId(EQUIPMENT, USER)).thenReturn(Optional.empty());
        when(photos.save(any())).thenAnswer(call -> call.getArgument(0));

        Photo photo = service.upload(USER, EQUIPMENT, "C:\\fotos\\..\\guitar\n.jpg", image("tiny.jpg"));

        assertEquals("guitar.jpg", photo.getOriginalFilename());
    }

    @Test
    @DisplayName("It rejects an upload to equipment of another user")
    void testOtherOwner() {
        doThrow(new EquipmentNotFoundException()).when(equipment).lockOwned(USER, EQUIPMENT);

        assertThrows(
                EquipmentNotFoundException.class, () -> service.upload(USER, EQUIPMENT, "a.jpg", image("tiny.jpg")));

        verifyNoInteractions(storage, events);
        verify(photos, never()).save(any());
    }

    @Test
    @DisplayName("It rejects a photo over the limit")
    void testLimit() {
        when(photos.countByEquipmentIdAndUserId(EQUIPMENT, USER)).thenReturn((long) MAX_PHOTOS);

        assertThrows(
                PhotoLimitReachedException.class, () -> service.upload(USER, EQUIPMENT, "a.jpg", image("tiny.jpg")));

        verifyNoInteractions(storage, events);
    }

    @Test
    @DisplayName("It rejects a file over the size limit before anything else")
    void testTooLarge() throws IOException {
        byte[] content = image("tiny.jpg");
        PhotoService small = service(content.length - 1L);

        assertThrows(FileTooLargeException.class, () -> small.upload(USER, EQUIPMENT, "a.jpg", content));

        verifyNoInteractions(equipment, storage, events);
    }

    @Test
    @DisplayName("It rejects content that is not an image")
    void testNotAnImage() {
        assertThrows(
                UnsupportedImageException.class, () -> service.upload(USER, EQUIPMENT, "a.jpg", image("fake.jpg")));

        verifyNoInteractions(storage, events);
    }

    @Test
    @DisplayName("It lists the photos of owned equipment")
    void testList() {
        List<Photo> stored = List.of(photo(), photo());
        when(photos.findAllByEquipmentIdAndUserId(EQUIPMENT, USER)).thenReturn(stored);

        assertSame(stored, service.list(USER, EQUIPMENT));
        verify(equipment).requireOwned(USER, EQUIPMENT);
    }

    @Test
    @DisplayName("It opens the thumbnail or the full file")
    void testOpenFile() {
        Photo photo = stored(photo());
        InputStream full = InputStream.nullInputStream();
        InputStream thumbnail = InputStream.nullInputStream();
        when(storage.open(photo.getStorageKey())).thenReturn(full);
        when(storage.open(photo.getThumbnailKey())).thenReturn(thumbnail);

        PhotoFile fullFile = service.openFile(USER, EQUIPMENT, photo.getId(), false);
        PhotoFile thumbnailFile = service.openFile(USER, EQUIPMENT, photo.getId(), true);

        assertSame(full, fullFile.content());
        assertSame(thumbnail, thumbnailFile.content());
        assertEquals("image/jpeg", fullFile.contentType());
    }

    @Test
    @DisplayName("It returns 404 for a photo of another equipment")
    void testPhotoNotFound() {
        UUID photoId = UUID.randomUUID();
        when(photos.findByIdAndEquipmentIdAndUserId(photoId, EQUIPMENT, USER)).thenReturn(Optional.empty());

        assertThrows(PhotoNotFoundException.class, () -> service.openFile(USER, EQUIPMENT, photoId, true));
        assertThrows(PhotoNotFoundException.class, () -> service.changeCaption(USER, EQUIPMENT, photoId, "x"));
        assertThrows(PhotoNotFoundException.class, () -> service.delete(USER, EQUIPMENT, photoId));
        verifyNoInteractions(storage, events);
    }

    @Test
    @DisplayName("It changes the caption and clears a blank one")
    void testCaption() {
        Photo photo = stored(photo());

        assertEquals(
                "Front view",
                service.changeCaption(USER, EQUIPMENT, photo.getId(), "  Front view ")
                        .getCaption());
        assertNull(service.changeCaption(USER, EQUIPMENT, photo.getId(), "   ").getCaption());
    }

    @Test
    @DisplayName("It saves the new order")
    void testReorder() {
        Photo first = withId(photo());
        Photo second = withId(photo());
        Photo third = withId(photo());
        when(photos.findAllByEquipmentIdAndUserId(EQUIPMENT, USER)).thenReturn(List.of(first, second, third));

        List<Photo> result = service.reorder(USER, EQUIPMENT, List.of(third.getId(), first.getId(), second.getId()));

        assertEquals(List.of(third, first, second), result);
        assertEquals(0, third.getSortOrder());
        assertEquals(1, first.getSortOrder());
        assertEquals(2, second.getSortOrder());
        verify(equipment).lockOwned(USER, EQUIPMENT);
    }

    @Test
    @DisplayName("It rejects an order that is not exactly the current photos")
    void testInvalidOrder() {
        Photo first = withId(photo());
        Photo second = withId(photo());
        when(photos.findAllByEquipmentIdAndUserId(EQUIPMENT, USER)).thenReturn(List.of(first, second));
        UUID a = first.getId();
        UUID b = second.getId();
        UUID other = UUID.randomUUID();

        for (List<UUID> order : List.of(List.of(a), List.of(a, b, other), List.of(a, other), List.of(a, a))) {
            assertThrows(InvalidPhotoOrderException.class, () -> service.reorder(USER, EQUIPMENT, order));
        }
        assertEquals(0, first.getSortOrder());
    }

    @Test
    @DisplayName("It deletes the photo and releases its files")
    void testDelete() {
        Photo photo = stored(photo());

        service.delete(USER, EQUIPMENT, photo.getId());

        verify(photos).deleteByIdAndEquipmentIdAndUserId(photo.getId(), EQUIPMENT, USER);
        ArgumentCaptor<PhotoFilesReleased> released = ArgumentCaptor.forClass(PhotoFilesReleased.class);
        verify(events).publishEvent(released.capture());
        assertEquals(
                List.of(photo.getStorageKey(), photo.getThumbnailKey()),
                released.getValue().keys());
        verify(storage, never()).delete(anyString());
    }

    private PhotoService service(long maxSizeBytes) {
        PhotoProperties properties = new PhotoProperties(MAX_PHOTOS, maxSizeBytes, 30_000_000L, 800, 400, 0.9f);
        return new PhotoService(
                photos,
                equipment,
                storage,
                new ImageInspector(properties.maxPixels()),
                new ImageProcessor(properties.jpegQuality(), properties.fullSize(), properties.thumbnailSize()),
                properties,
                events);
    }

    private Photo stored(Photo photo) {
        withId(photo);
        when(photos.findByIdAndEquipmentIdAndUserId(photo.getId(), EQUIPMENT, USER))
                .thenReturn(Optional.of(photo));
        return photo;
    }

    private static Photo withId(Photo photo) {
        ReflectionTestUtils.setField(photo, "id", UUID.randomUUID());
        return photo;
    }

    private static Photo photo() {
        String id = UUID.randomUUID().toString();
        return new Photo(EQUIPMENT, "a.jpg", "image/jpeg", 100, "photos/aa/" + id, "photos/bb/" + id, 0);
    }

    private static byte[] image(String name) throws IOException {
        try (InputStream in = PhotoServiceTest.class.getResourceAsStream("/images/" + name)) {
            return in.readAllBytes();
        }
    }
}
