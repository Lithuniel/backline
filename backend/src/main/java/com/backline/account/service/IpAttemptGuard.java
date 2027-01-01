package com.backline.account.service;

import com.backline.account.service.exception.TooManyAttemptsException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class IpAttemptGuard {

    private final AttemptLimiter loginIpLimiter;
    private final AttemptLimiter registerIpLimiter;
    private final AttemptLimiter confirmIpLimiter;
    private final AttemptLimiter demoIpLimiter;
    private final AttemptLimiter forgotIpLimiter;
    private final AttemptLimiter resetIpLimiter;

    public IpAttemptGuard(
            AttemptLimiter loginIpLimiter,
            AttemptLimiter registerIpLimiter,
            AttemptLimiter confirmIpLimiter,
            AttemptLimiter demoIpLimiter,
            AttemptLimiter forgotIpLimiter,
            AttemptLimiter resetIpLimiter) {
        this.loginIpLimiter = loginIpLimiter;
        this.registerIpLimiter = registerIpLimiter;
        this.confirmIpLimiter = confirmIpLimiter;
        this.demoIpLimiter = demoIpLimiter;
        this.forgotIpLimiter = forgotIpLimiter;
        this.resetIpLimiter = resetIpLimiter;
    }

    public void login(String ip) {
        acquire(loginIpLimiter, ip, "Login");
    }

    public void register(String ip) {
        acquire(registerIpLimiter, ip, "Registration");
    }

    public void confirm(String ip) {
        acquire(confirmIpLimiter, ip, "Registration link");
    }

    public void demo(String ip) {
        acquire(demoIpLimiter, ip, "Demo");
    }

    public void forgot(String ip) {
        acquire(forgotIpLimiter, ip, "Password reset request");
    }

    public void reset(String ip) {
        acquire(resetIpLimiter, ip, "Password reset");
    }

    private static void acquire(AttemptLimiter limiter, String ip, String action) {
        try {
            limiter.acquire(ip);
        } catch (TooManyAttemptsException ex) {
            log.warn("{} blocked by the address limit", action);
            throw ex;
        }
    }
}
