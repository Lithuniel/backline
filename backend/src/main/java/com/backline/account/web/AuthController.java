package com.backline.account.web;

import com.backline.account.service.AuthService;
import com.backline.account.service.DemoAccountService;
import com.backline.account.service.IpAttemptGuard;
import com.backline.account.web.dto.DemoSessionResponse;
import com.backline.account.web.dto.LoginRequest;
import com.backline.account.web.dto.RefreshRequest;
import com.backline.account.web.dto.RegisterRequest;
import com.backline.account.web.dto.TokenResponse;
import com.backline.account.web.dto.UserResponse;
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
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final DemoAccountService demoAccount;
    private final IpAttemptGuard ipGuard;

    public AuthController(AuthService authService, DemoAccountService demoAccount, IpAttemptGuard ipGuard) {
        this.authService = authService;
        this.demoAccount = demoAccount;
        this.ipGuard = ipGuard;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public UserResponse register(@Valid @RequestBody RegisterRequest request, HttpServletRequest http) {
        ipGuard.register(ClientIp.of(http));
        return UserResponse.from(authService.register(request.email(), request.password(), request.displayName()));
    }

    @PostMapping("/login")
    public TokenResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        ipGuard.login(ClientIp.of(http));
        return TokenResponse.from(authService.login(request.email(), request.password()));
    }

    @PostMapping("/refresh")
    public TokenResponse refresh(@Valid @RequestBody RefreshRequest request) {
        return TokenResponse.from(authService.refresh(request.refreshToken()));
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@Valid @RequestBody RefreshRequest request) {
        authService.logout(request.refreshToken());
    }

    @PostMapping("/demo")
    public DemoSessionResponse demo(HttpServletRequest http) {
        ipGuard.demo(ClientIp.of(http));
        return DemoSessionResponse.from(demoAccount.startSession());
    }
}
