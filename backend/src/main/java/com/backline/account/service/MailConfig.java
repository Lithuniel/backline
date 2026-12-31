package com.backline.account.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

@Configuration
@EnableConfigurationProperties(PasswordResetProperties.class)
public class MailConfig {

    private static final int THREADS = 2;
    private static final int QUEUE_CAPACITY = 50;
    private static final int SHUTDOWN_SECONDS = 10;

    @Bean
    public AccountMailer accountMailer(
            JavaMailSender sender,
            PasswordResetProperties properties,
            @Value("${spring.mail.host}") String host,
            @Value("${backline.mail.from}") String from) {
        if (host.isBlank()) {
            return new DisabledAccountMailer();
        }
        if (from.isBlank()) {
            throw new IllegalStateException("MAIL_FROM is missing (it is required with MAIL_HOST)");
        }
        return new SmtpAccountMailer(sender, properties, from);
    }

    // Not a default candidate, so Spring Boot keeps its own executor for everything else.
    @Bean(defaultCandidate = false)
    public ThreadPoolTaskExecutor mailExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(THREADS);
        executor.setMaxPoolSize(THREADS);
        executor.setQueueCapacity(QUEUE_CAPACITY);
        executor.setThreadNamePrefix("mail-");
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.setAwaitTerminationSeconds(SHUTDOWN_SECONDS);
        return executor;
    }
}
