package com.backline.account.web;

import com.backline.account.service.IpAttemptGuard;
import com.backline.account.service.RegistrationService;
import com.backline.account.web.dto.ConfirmRegistrationRequest;
import com.backline.account.web.dto.RegisterRequest;
import com.backline.account.web.dto.TokenResponse;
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
@RequestMapping("/api/v1/auth/register")
public class RegistrationController {

    private final RegistrationService registration;
    private final IpAttemptGuard ipGuard;

    public RegistrationController(RegistrationService registration, IpAttemptGuard ipGuard) {
        this.registration = registration;
        this.ipGuard = ipGuard;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.ACCEPTED)
    public void register(@Valid @RequestBody RegisterRequest request, HttpServletRequest http) {
        ipGuard.register(ClientIp.of(http));
        registration.request(request.email());
    }

    @PostMapping("/confirm")
    @ResponseStatus(HttpStatus.CREATED)
    public TokenResponse confirm(@Valid @RequestBody ConfirmRegistrationRequest request, HttpServletRequest http) {
        ipGuard.confirm(ClientIp.of(http));
        return TokenResponse.from(registration.confirm(request.token(), request.password(), request.displayName()));
    }
}
