package com.backline.account.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.task.TaskExecutor;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class BackgroundMail {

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
            // The message of a mail error can contain the address, so only its type is logged.
            log.warn("Email not sent: {}", ex.getClass().getSimpleName());
        }
    }
}
