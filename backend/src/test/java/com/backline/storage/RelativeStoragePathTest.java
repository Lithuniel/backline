package com.backline.storage;

import static org.junit.jupiter.api.Assertions.assertFalse;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest(
        webEnvironment = WebEnvironment.RANDOM_PORT,
        properties = "backline.storage.local.base-path=../backend/target/test-storage")
@ActiveProfiles("test")
class RelativeStoragePathTest {

    @Autowired
    private FileStorage storage;

    @Test
    @DisplayName("It starts with a storage path that goes up a folder")
    void testParentPath() {
        assertFalse(storage.exists(StorageKeys.newKey("photos")));
    }
}
