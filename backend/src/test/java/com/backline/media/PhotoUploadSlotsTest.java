package com.backline.media;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backline.media.service.PhotoUploadSlots;
import com.backline.media.service.UploadSlotProperties;
import com.backline.media.service.exception.ServerBusyException;
import java.time.Duration;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class PhotoUploadSlotsTest {

    private final PhotoUploadSlots slots = new PhotoUploadSlots(new UploadSlotProperties(1, Duration.ofMillis(50)));

    @Test
    @DisplayName("It returns the result of the upload")
    void testReturnsResult() {
        assertEquals("photo", slots.run(() -> "photo"));
    }

    @Test
    @DisplayName("It rejects an upload when every slot is busy")
    void testBusy() throws Exception {
        CountDownLatch started = new CountDownLatch(1);
        CountDownLatch finish = new CountDownLatch(1);
        try (ExecutorService executor = Executors.newSingleThreadExecutor()) {
            Future<Boolean> first = executor.submit(() -> slots.run(() -> {
                started.countDown();
                return await(finish);
            }));
            assertTrue(started.await(10, TimeUnit.SECONDS));

            assertThrows(ServerBusyException.class, () -> slots.run(() -> "photo"));

            finish.countDown();
            assertTrue(first.get(10, TimeUnit.SECONDS));
        }
        assertEquals("photo", slots.run(() -> "photo"));
    }

    @Test
    @DisplayName("It frees the slot when the upload fails")
    void testFreesOnFailure() {
        assertThrows(
                IllegalStateException.class,
                () -> slots.run(() -> {
                    throw new IllegalStateException("broken");
                }));

        assertEquals("photo", slots.run(() -> "photo"));
    }

    @Test
    @DisplayName("It keeps the interruption of the thread")
    void testInterrupted() {
        Thread.currentThread().interrupt();

        assertThrows(ServerBusyException.class, () -> slots.run(() -> "photo"));

        assertTrue(Thread.interrupted());
    }

    private static boolean await(CountDownLatch latch) {
        try {
            return latch.await(10, TimeUnit.SECONDS);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return false;
        }
    }
}
