package com.backline.demo;

import com.backline.account.service.DemoAccountService;
import com.backline.demo.DemoInstrument.DemoPhoto;
import com.backline.equipment.domain.Equipment;
import com.backline.equipment.service.EquipmentService;
import com.backline.media.domain.Photo;
import com.backline.media.service.PhotoService;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@ConditionalOnBooleanProperty("backline.demo.enabled")
class DemoSeeder implements ApplicationRunner {

    private static final int VERSION_BYTES = 8;

    private final DemoAccountService accounts;
    private final EquipmentService equipment;
    private final PhotoService photos;
    private final DemoContent content;

    DemoSeeder(DemoAccountService accounts, EquipmentService equipment, PhotoService photos, DemoContent content) {
        this.accounts = accounts;
        this.equipment = equipment;
        this.photos = photos;
        this.content = content;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            seed();
        } catch (IOException | RuntimeException ex) {
            log.error("The demo data could not be loaded", ex);
        }
    }

    void seed() throws IOException {
        UUID userId = accounts.ensureAccount();
        List<DemoItem> expected = new ArrayList<>();
        for (DemoInstrument instrument : content.instruments()) {
            expected.add(new DemoItem(instrument, version(instrument)));
        }
        List<Equipment> current = equipment
                .list(
                        userId,
                        null,
                        null,
                        null,
                        Pageable.unpaged(Sort.by("createdAt").descending()))
                .getContent();
        if (isUpToDate(userId, current, expected)) {
            log.info("Demo data is up to date");
            return;
        }
        current.forEach(item -> equipment.delete(userId, item.getId()));
        for (DemoItem item : expected.reversed()) {
            create(userId, item);
        }
        log.info("Demo data loaded");
    }

    private boolean isUpToDate(UUID userId, List<Equipment> current, List<DemoItem> expected) {
        if (current.size() != expected.size()) {
            return false;
        }
        for (int index = 0; index < expected.size(); index++) {
            List<DemoPhoto> stored = photos.list(userId, current.get(index).getId()).stream()
                    .map(photo -> new DemoPhoto(photo.getOriginalFilename(), photo.getCaption()))
                    .toList();
            if (!stored.equals(expected.get(index).storedPhotos())) {
                return false;
            }
        }
        return true;
    }

    private void create(UUID userId, DemoItem item) throws IOException {
        UUID equipmentId = equipment
                .create(userId, item.instrument().equipment())
                .equipment()
                .getId();
        for (DemoPhoto demoPhoto : item.instrument().photos()) {
            Photo photo =
                    photos.upload(userId, equipmentId, item.storedName(demoPhoto), content.photo(demoPhoto.file()));
            photos.changeCaption(userId, equipmentId, photo.getId(), demoPhoto.caption());
        }
    }

    private String version(DemoInstrument instrument) throws IOException {
        MessageDigest digest = sha256();
        digest.update(instrument.toString().getBytes(StandardCharsets.UTF_8));
        for (DemoPhoto photo : instrument.photos()) {
            digest.update(content.photo(photo.file()));
        }
        return HexFormat.of().formatHex(digest.digest(), 0, VERSION_BYTES);
    }

    private static MessageDigest sha256() {
        try {
            return MessageDigest.getInstance("SHA-256");
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 is not available", ex);
        }
    }

    private record DemoItem(DemoInstrument instrument, String version) {

        String storedName(DemoPhoto photo) {
            return version + "-" + photo.file();
        }

        List<DemoPhoto> storedPhotos() {
            return instrument.photos().stream()
                    .map(photo -> new DemoPhoto(storedName(photo), photo.caption()))
                    .toList();
        }
    }
}
