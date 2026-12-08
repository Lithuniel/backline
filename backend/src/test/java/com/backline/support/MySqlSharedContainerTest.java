package com.backline.support;

import javax.sql.DataSource;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class MySqlSharedContainerTest extends AbstractMySqlIntegrationTest {

    @Autowired
    private DataSource dataSource;

    @Test
    @DisplayName("It reuses the container of the other test classes")
    void testSameContainer() throws Exception {
        assertSharedContainer(dataSource);
    }
}
