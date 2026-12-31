package com.backline.account.service;

import com.backline.account.domain.AppUser;
import com.backline.account.repository.AppUserRepository;
import com.backline.account.service.exception.EmailAlreadyRegisteredException;
import com.backline.account.service.exception.InvalidCredentialsException;
import com.backline.account.service.exception.InvalidRefreshTokenException;
import com.backline.account.service.exception.TooManyAttemptsException;
import com.backline.common.security.AccessTokenIssuer;
import java.util.Locale;
import java.util.Optional;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
public class AuthService {

    private static final String REGISTER_KEY = "register";

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AccessTokenIssuer accessTokens;
    private final RefreshTokenService refreshTokens;
    private final AttemptLimiter loginLimiter;
    private final AttemptLimiter registerLimiter;
    private final String dummyHash;

    public AuthService(
            AppUserRepository users,
            PasswordEncoder passwordEncoder,
            AccessTokenIssuer accessTokens,
            RefreshTokenService refreshTokens,
            AttemptLimiter loginLimiter,
            AttemptLimiter registerLimiter) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.accessTokens = accessTokens;
        this.refreshTokens = refreshTokens;
        this.loginLimiter = loginLimiter;
        this.registerLimiter = registerLimiter;
        this.dummyHash = passwordEncoder.encode("dummy-password-for-timing");
    }

    @Transactional
    public AppUser register(String email, String password, String displayName) {
        registerLimiter.acquire(REGISTER_KEY);
        String normalized = normalize(email);
        if (normalized.equals(DemoAccountService.EMAIL) || users.existsByEmail(normalized)) {
            throw new EmailAlreadyRegisteredException();
        }
        try {
            return users.saveAndFlush(new AppUser(normalized, passwordEncoder.encode(password), displayName.strip()));
        } catch (DataIntegrityViolationException ex) {
            throw new EmailAlreadyRegisteredException();
        }
    }

    @Transactional
    public AuthTokens login(String email, String password) {
        String normalized = normalize(email);
        acquireLogin(normalized);
        Optional<AppUser> user =
                users.findByEmail(normalized).filter(found -> found.getEmail().equals(normalized));
        String hash = user.map(AppUser::getPasswordHash).orElse(dummyHash);
        boolean matches = passwordEncoder.matches(password, hash);
        if (user.isEmpty() || !matches) {
            log.warn("Failed login attempt for {}", mask(normalized));
            throw new InvalidCredentialsException();
        }
        // The password can change while it is being checked.
        users.lockByIdAndPasswordHash(user.get().getId(), hash).orElseThrow(InvalidCredentialsException::new);
        loginLimiter.reset(normalized);
        return tokensFor(refreshTokens.issue(user.get().getId()));
    }

    @Transactional(noRollbackFor = InvalidRefreshTokenException.class)
    public AuthTokens refresh(String refreshToken) {
        return tokensFor(refreshTokens.rotate(refreshToken));
    }

    @Transactional
    public void logout(String refreshToken) {
        refreshTokens.revokeFamily(refreshToken);
    }

    private void acquireLogin(String email) {
        try {
            loginLimiter.acquire(email);
        } catch (TooManyAttemptsException ex) {
            log.warn("Login blocked for {}", mask(email));
            throw ex;
        }
    }

    private AuthTokens tokensFor(IssuedRefreshToken refresh) {
        return new AuthTokens(accessTokens.issue(refresh.userId()), accessTokens.accessTtlSeconds(), refresh.value());
    }

    static String normalize(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    static String mask(String email) {
        int at = email.indexOf('@');
        if (at < 1) {
            return "***";
        }
        String masked = email.charAt(0) + "***" + email.substring(at);
        return masked.replaceAll("\\p{Cntrl}", "_");
    }
}
