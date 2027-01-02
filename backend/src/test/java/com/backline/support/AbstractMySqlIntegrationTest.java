package com.backline.support;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.sql.Connection;
import java.sql.SQLException;
import javax.sql.DataSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest(
        properties = {
            "spring.datasource.url=jdbc:tc:mysql:8.4:///backline?TC_DAEMON=true",
            "spring.datasource.driver-class-name=org.testcontainers.jdbc.ContainerDatabaseDriver",
            "spring.datasource.username=",
            "spring.datasource.password=",
            "spring.jpa.hibernate.ddl-auto=validate",
            "spring.flyway.enabled=true",
            "backline.jwt.secret=test-secret-with-at-least-32-characters",
            "backline.storage.local.base-path=target/test-storage",
            "backline.exchange.enabled=false"
        })
@Testcontainers(disabledWithoutDocker = true)
public abstract class AbstractMySqlIntegrationTest {

    private static String firstUrl;

    protected static synchronized void assertSharedContainer(DataSource dataSource) throws SQLException {
        try (Connection connection = dataSource.getConnection()) {
            String url = connection.getMetaData().getURL();
            if (firstUrl == null) {
                firstUrl = url;
            }
            assertEquals(firstUrl, url);
        }
    }
}
