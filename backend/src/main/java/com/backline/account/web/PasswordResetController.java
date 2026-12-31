package com.backline.account.web;

import com.backline.account.service.IpAttemptGuard;
import com.backline.account.service.PasswordResetService;
import com.backline.account.web.dto.ForgotPasswordRequest;
import com.backline.account.web.dto.ResetPasswordRequest;
import com.backline.common.web.ClientIp;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth/password")
public class PasswordResetController {

    private final PasswordResetService passwordReset;
    private final IpAttemptGuard ipGuard;

    public PasswordResetController(PasswordResetService passwordReset, IpAttemptGuard ipGuard) {
        this.passwordReset = passwordReset;
        this.ipGuard = ipGuard;
    }

    @PostMapping("/forgot")
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void forgot(@Valid @RequestBody ForgotPasswordRequest request, HttpServletRequest http) {
        ipGuard.forgot(ClientIp.of(http));
        passwordReset.forgot(request.email());
    }

    @PostMapping("/reset")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset(@Valid @RequestBody ResetPasswordRequest request, HttpServletRequest http) {
        ipGuard.reset(ClientIp.of(http));
        passwordReset.reset(request.token(), request.newPassword());
    }
}
