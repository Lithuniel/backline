package com.backline.account.service;

import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.task.TaskExecutor;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class BackgroundMail {

    private static final int MAX_CAUSES = 4;

    private final TaskExecutor executor;

    public BackgroundMail(@Qualifier("mailExecutor") TaskExecutor executor) {
        this.executor = executor;
    }

    public void run(Runnable task) {
        try {
            executor.execute(() -> runSafely(task));
        } catch (TaskRejectedException ex) {
            log.warn("Email dropped: the queue is full");
        }
    }

    private static void runSafely(Runnable task) {
        try {
            task.run();
        } catch (RuntimeException ex) {
            // The message of a mail error can contain the address, so only the types are logged.
            log.warn("Email not sent: {}", typesOf(ex));
        }
    }

    private static String typesOf(Throwable error) {
        return Stream.iterate(error, Objects::nonNull, Throwable::getCause)
                .limit(MAX_CAUSES)
                .map(cause -> cause.getClass().getSimpleName())
                .collect(Collectors.joining(" < "));
    }
}
