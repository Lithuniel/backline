package com.backline.media.service;

import com.backline.media.service.exception.ServerBusyException;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@EnableConfigurationProperties(UploadSlotProperties.class)
public class PhotoUploadSlots {

    private final Semaphore slots;
    private final long maxWaitMillis;

    public PhotoUploadSlots(UploadSlotProperties properties) {
        this.slots = new Semaphore(properties.maxConcurrent(), true);
        this.maxWaitMillis = properties.maxWait().toMillis();
    }

    public <T> T run(Supplier<T> upload) {
        if (!acquire()) {
            throw new ServerBusyException();
        }
        try {
            return upload.get();
        } finally {
            slots.release();
        }
    }

    private boolean acquire() {
        try {
            return slots.tryAcquire(maxWaitMillis, TimeUnit.MILLISECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }
}
