package com.backline.media.web;

import com.backline.common.security.CurrentUser;
import com.backline.media.service.PhotoFile;
import com.backline.media.service.PhotoService;
import com.backline.media.service.PhotoUploadSlots;
import com.backline.media.web.dto.CaptionRequest;
import com.backline.media.web.dto.PhotoOrderRequest;
import com.backline.media.web.dto.PhotoResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import org.springframework.core.io.InputStreamResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/equipment/{equipmentId}/photos")
public class PhotoController {

    private static final String THUMBNAIL = "thumb";
    private static final Duration FILE_CACHE = Duration.ofMinutes(5);

    private final PhotoService service;
    private final CurrentUser currentUser;
    private final PhotoUploadSlots uploadSlots;

    public PhotoController(PhotoService service, CurrentUser currentUser, PhotoUploadSlots uploadSlots) {
        this.service = service;
        this.currentUser = currentUser;
        this.uploadSlots = uploadSlots;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    public PhotoResponse upload(@PathVariable UUID equipmentId, @RequestPart("file") MultipartFile file) {
        UUID userId = currentUser.id();
        return PhotoResponse.from(
                uploadSlots.run(() -> service.upload(userId, equipmentId, file.getOriginalFilename(), read(file))));
    }

    @GetMapping
    public List<PhotoResponse> list(@PathVariable UUID equipmentId) {
        return service.list(currentUser.id(), equipmentId).stream()
                .map(PhotoResponse::from)
                .toList();
    }

    @GetMapping("/{photoId}/file")
    public ResponseEntity<InputStreamResource> file(
            @PathVariable UUID equipmentId,
            @PathVariable UUID photoId,
            @RequestParam(name = "size", defaultValue = "full") @Pattern(regexp = "thumb|full") String size) {
        PhotoFile file = service.openFile(currentUser.id(), equipmentId, photoId, THUMBNAIL.equals(size));
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .cacheControl(CacheControl.maxAge(FILE_CACHE).cachePrivate())
                .header("X-Content-Type-Options", "nosniff")
                .body(new InputStreamResource(file.content()));
    }

    @PatchMapping("/{photoId}")
    public PhotoResponse changeCaption(
            @PathVariable UUID equipmentId, @PathVariable UUID photoId, @Valid @RequestBody CaptionRequest request) {
        return PhotoResponse.from(service.changeCaption(currentUser.id(), equipmentId, photoId, request.caption()));
    }

    @PutMapping("/order")
    public List<PhotoResponse> reorder(@PathVariable UUID equipmentId, @Valid @RequestBody PhotoOrderRequest request) {
        return service.reorder(currentUser.id(), equipmentId, request.photoIds()).stream()
                .map(PhotoResponse::from)
                .toList();
    }

    @DeleteMapping("/{photoId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID equipmentId, @PathVariable UUID photoId) {
        service.delete(currentUser.id(), equipmentId, photoId);
    }

    private static byte[] read(MultipartFile file) {
        try {
            return file.getBytes();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
