package com.backline.account.service;

import com.backline.account.service.exception.TooManyAttemptsException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class IpAttemptGuard {

    private final AttemptLimiter loginIpLimiter;
    private final AttemptLimiter registerIpLimiter;
    private final AttemptLimiter demoIpLimiter;

    public IpAttemptGuard(
            AttemptLimiter loginIpLimiter, AttemptLimiter registerIpLimiter, AttemptLimiter demoIpLimiter) {
        this.loginIpLimiter = loginIpLimiter;
        this.registerIpLimiter = registerIpLimiter;
        this.demoIpLimiter = demoIpLimiter;
    }

    public void login(String ip) {
        acquire(loginIpLimiter, ip, "Login");
    }

    public void register(String ip) {
        acquire(registerIpLimiter, ip, "Registration");
    }

    public void demo(String ip) {
        acquire(demoIpLimiter, ip, "Demo");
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
