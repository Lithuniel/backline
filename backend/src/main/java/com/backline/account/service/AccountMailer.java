package com.backline.account.service;

public interface AccountMailer {

    void sendPasswordReset(String email, String token);

    void sendPasswordChanged(String email);
}
