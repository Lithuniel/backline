package com.backline.account.service;

import lombok.extern.slf4j.Slf4j;

@Slf4j
public class DisabledAccountMailer implements AccountMailer {

    @Override
    public void sendRegistration(String email, String token) {
        logSkipped();
    }

    @Override
    public void sendAlreadyRegistered(String email) {
        logSkipped();
    }

    @Override
    public void sendPasswordReset(String email, String token) {
        logSkipped();
    }

    @Override
    public void sendPasswordChanged(String email) {
        logSkipped();
    }

    private static void logSkipped() {
        log.warn("Email not sent: MAIL_HOST is not set");
    }
}
