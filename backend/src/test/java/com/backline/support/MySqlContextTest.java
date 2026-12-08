package com.backline.support;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import javax.sql.DataSource;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class MySqlContextTest extends AbstractMySqlIntegrationTest {

    @Autowired
    private DataSource dataSource;

    @Test
    @DisplayName("It starts the context against a real MySQL 8")
    void testContextLoads() throws Exception {
        try (Connection connection = dataSource.getConnection();
                Statement statement = connection.createStatement();
                ResultSet result = statement.executeQuery("SELECT VERSION()")) {
            assertTrue(result.next());
            assertTrue(result.getString(1).startsWith("8."));
        }
    }

    @Test
    @DisplayName("It uses the shared container")
    void testSharedContainer() throws Exception {
        assertSharedContainer(dataSource);
    }
}
