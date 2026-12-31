package com.backline.account.service;

import com.backline.account.domain.AppUser;
import com.backline.account.domain.TokenPurpose;
import com.backline.account.repository.AppUserRepository;
import com.backline.account.service.exception.InvalidTokenException;
import com.backline.account.service.exception.TooManyAttemptsException;
import java.util.UUID;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

@Slf4j
@Service
public class PasswordResetService {

    private static final String MAIL_KEY = "password-reset";

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final OneTimeTokenService oneTimeTokens;
    private final RefreshTokenService refreshTokens;
    private final AccountMailer mailer;
    private final BackgroundMail background;
    private final PasswordResetProperties properties;
    private final TransactionTemplate transaction;
    private final AttemptLimiter loginLimiter;
    private final AttemptLimiter forgotLimiter;
    private final AttemptLimiter resetMailLimiter;

    public PasswordResetService(
            AppUserRepository users,
            PasswordEncoder passwordEncoder,
            OneTimeTokenService oneTimeTokens,
            RefreshTokenService refreshTokens,
            AccountMailer mailer,
            BackgroundMail background,
            PasswordResetProperties properties,
            PlatformTransactionManager transactionManager,
            AttemptLimiter loginLimiter,
            AttemptLimiter forgotLimiter,
            AttemptLimiter resetMailLimiter) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.oneTimeTokens = oneTimeTokens;
        this.refreshTokens = refreshTokens;
        this.mailer = mailer;
        this.background = background;
        this.properties = properties;
        this.transaction = new TransactionTemplate(transactionManager);
        // Avoids deadlocks with the sessions that change at the same time.
        this.transaction.setIsolationLevel(TransactionDefinition.ISOLATION_READ_COMMITTED);
        this.loginLimiter = loginLimiter;
        this.forgotLimiter = forgotLimiter;
        this.resetMailLimiter = resetMailLimiter;
    }

    // The account is looked up in the background too, so the answer takes the same time
    // whether it exists or not.
    public void forgot(String email) {
        String normalized = AuthService.normalize(email);
        forgotLimiter.acquire(normalized);
        background.run(() -> sendLink(normalized));
    }

    public void reset(String token, String newPassword) {
        String email = transaction.execute(status -> changePassword(token, newPassword));
        loginLimiter.reset(email);
        background.run(() -> mailer.sendPasswordChanged(email));
    }

    private void sendLink(String email) {
        if (email.equals(DemoAccountService.EMAIL)) {
            return;
        }
        // MySQL treats some accented letters as equal, so the exact address is checked again.
        users.findByEmail(email).filter(user -> user.getEmail().equals(email)).ifPresent(user -> {
            try {
                resetMailLimiter.acquire(MAIL_KEY);
            } catch (TooManyAttemptsException ex) {
                log.warn("Password reset email not sent: the daily limit is reached");
                return;
            }
            String token = oneTimeTokens.issue(user.getId(), TokenPurpose.PASSWORD_RESET, properties.tokenTtl());
            mailer.sendPasswordReset(user.getEmail(), token);
        });
    }

    private String changePassword(String token, String newPassword) {
        UUID userId = oneTimeTokens.consume(token, TokenPurpose.PASSWORD_RESET);
        String newHash = passwordEncoder.encode(newPassword);
        // Same order as a login or a session renewal: first the user, then the sessions.
        AppUser user = users.lockById(userId).orElseThrow(InvalidTokenException::new);
        user.changePassword(newHash);
        users.saveAndFlush(user);
        refreshTokens.revokeAll(userId);
        log.info("Password reset for user {}", userId);
        return user.getEmail();
    }
}
