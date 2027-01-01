package com.backline.account.service;

public interface AccountMailer {

    void sendRegistration(String email, String token);

    void sendAlreadyRegistered(String email);

    void sendPasswordReset(String email, String token);

    void sendPasswordChanged(String email);
}
